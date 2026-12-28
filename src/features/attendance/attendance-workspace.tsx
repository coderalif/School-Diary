"use client";

import * as React from "react";
import { CalendarCheck, Save } from "lucide-react";
import { formatDateBD, toDhakaDateKey } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";

type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";

interface RefItem { _id: string; name: string; classId?: string; }
interface StudentItem { _id: string; studentId: string; name: string; currentEnrollment?: { rollNo?: number } | null; }
interface AttendanceRecord { _id: string; studentId: string; dateKey: string; status: AttendanceStatus; remarks?: string; }

const STATUS_VARIANTS: Record<AttendanceStatus, "success" | "destructive" | "warning" | "secondary"> = {
  PRESENT: "success", ABSENT: "destructive", LATE: "warning", EXCUSED: "secondary",
};

const STATUS_COLORS: Record<AttendanceStatus, string> = {
  PRESENT: "bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-900/60 dark:text-emerald-400",
  ABSENT:  "bg-red-50 border-red-200 text-red-700 dark:bg-red-950/40 dark:border-red-900/60 dark:text-red-400",
  LATE:    "bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-950/40 dark:border-amber-900/60 dark:text-amber-400",
  EXCUSED: "bg-secondary border-border text-muted-foreground",
};

export function AttendanceWorkspace({ canMark = false }: { canMark?: boolean }) {
  const { toast } = useToast();
  const [sessions, setSessions] = React.useState<RefItem[]>([]);
  const [classes,  setClasses]  = React.useState<RefItem[]>([]);
  const [sections, setSections] = React.useState<RefItem[]>([]);
  const [students, setStudents] = React.useState<StudentItem[]>([]);
  const [records,  setRecords]  = React.useState<AttendanceRecord[]>([]);

  const [sessionId, setSessionId] = React.useState("");
  const [classId,   setClassId]   = React.useState("");
  const [sectionId, setSectionId] = React.useState("");
  const [dateKey,   setDateKey]   = React.useState(() => toDhakaDateKey());
  const [marks,     setMarks]     = React.useState<Record<string, AttendanceStatus>>({});

  const [isLoading, setIsLoading] = React.useState(true);
  const [isSaving,  setIsSaving]  = React.useState(false);
  const [error,     setError]     = React.useState<string | null>(null);

  const loadRefs = React.useCallback(async () => {
    const [sessRes, clsRes, secRes] = await Promise.all([fetch("/api/v1/academics/sessions"), fetch("/api/v1/academics/classes"), fetch("/api/v1/academics/sections")]);
    const [sessJson, clsJson, secJson] = await Promise.all([sessRes.json(), clsRes.json(), secRes.json()]);
    return { sessions: (sessJson.data ?? []) as RefItem[], classes: (clsJson.data ?? []) as RefItem[], sections: (secJson.data ?? []) as RefItem[] };
  }, []);

  const loadGridOrHistory = React.useCallback(async () => {
    setIsLoading(true); setError(null);
    try {
      if (!canMark) {
        const res  = await fetch("/api/v1/attendance");
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed to load attendance.");
        setRecords(json.data ?? []); return;
      }
      if (!sessionId || !classId || !sectionId) { setStudents([]); setRecords([]); return; }
      const [studRes, attRes] = await Promise.all([
        fetch(`/api/v1/people/students?sessionId=${sessionId}&classId=${classId}&sectionId=${sectionId}&limit=50`),
        fetch(`/api/v1/attendance?sessionId=${sessionId}&classId=${classId}&sectionId=${sectionId}&dateKey=${dateKey}`),
      ]);
      const studJson = await studRes.json();
      const attJson  = await attRes.json();
      if (!studRes.ok || !studJson.success) throw new Error(studJson.error?.message ?? "Failed to load class students.");
      const loadedStudents   = (studJson.data.items ?? []) as StudentItem[];
      const loadedAttendance = (attJson.data  ?? []) as AttendanceRecord[];
      const map: Record<string, AttendanceStatus> = {};
      for (const s of loadedStudents) {
        const existing = loadedAttendance.find((a) => a.studentId === s._id);
        map[s._id] = existing?.status ?? "PRESENT";
      }
      setStudents(loadedStudents); setRecords(loadedAttendance); setMarks(map);
    } catch (err) { setError(err instanceof Error ? err.message : "Failed to load attendance."); }
    finally { setIsLoading(false); }
  }, [canMark, classId, dateKey, sectionId, sessionId]);

  React.useEffect(() => {
    let active = true;
    loadRefs().then((refs) => {
      if (!active) return;
      setSessions(refs.sessions); setClasses(refs.classes); setSections(refs.sections);
    }).catch(() => {}).finally(() => {
      if (active && !canMark) void loadGridOrHistory();
      else if (active) setIsLoading(false);
    });
    return () => { active = false; };
  }, [canMark, loadGridOrHistory, loadRefs]);

  const handleSave = async () => {
    if (!sessionId || !classId || !sectionId || students.length === 0) return;
    setIsSaving(true);
    try {
      const res  = await fetch("/api/v1/attendance", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId, classId, sectionId, dateKey, entries: students.map((s) => ({ studentId: s._id, status: marks[s._id] ?? "PRESENT" })) }) });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed to save attendance.");
      toast({ type: "success", title: "Attendance saved for " + formatDateBD(dateKey) });
      await loadGridOrHistory();
    } catch (err) { toast({ type: "error", title: "Save failed", description: err instanceof Error ? err.message : "Error saving attendance" }); }
    finally { setIsSaving(false); }
  };

  const summaryCounts = React.useMemo(() => {
    const counts: Record<AttendanceStatus, number> = { PRESENT: 0, ABSENT: 0, LATE: 0, EXCUSED: 0 };
    for (const s of students) {
      counts[marks[s._id] ?? "PRESENT"] += 1;
    }
    return counts;
  }, [marks, students]);

  const handleMarkAllPresent = () => {
    const next: Record<string, AttendanceStatus> = {};
    for (const s of students) next[s._id] = "PRESENT";
    setMarks(next);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Daily Attendance"
        description={canMark ? "Mark daily Present, Absent, Late, or Excused status (Asia/Dhaka date boundary)." : "View daily attendance records."}
        actions={canMark && students.length > 0 ? (
          <Button onClick={handleSave} isLoading={isSaving} size="sm"><Save className="h-4 w-4" /> Save Attendance</Button>
        ) : undefined}
      />

      {canMark && (
        <Card>
          <CardContent className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-1.5">
              <Label>Session</Label>
              <Select value={sessionId} onChange={(e) => setSessionId(e.target.value)}>
                <option value="">Select Session</option>
                {sessions.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Class</Label>
              <Select value={classId} onChange={(e) => setClassId(e.target.value)}>
                <option value="">Select Class</option>
                {classes.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Section</Label>
              <Select value={sectionId} onChange={(e) => setSectionId(e.target.value)}>
                <option value="">Select Section</option>
                {sections.filter((s) => !classId || s.classId === classId).map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Date (Asia/Dhaka)</Label>
              <Input type="date" value={dateKey} onChange={(e) => setDateKey(e.target.value)} />
            </div>
            <div className="flex items-end">
              <Button type="button" variant="outline" className="w-full" onClick={loadGridOrHistory}>
                <CalendarCheck className="h-4 w-4" /> Load Grid
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {isLoading ? <TableSkeleton /> : error ? <ErrorState message={error} onRetry={loadGridOrHistory} /> : canMark ? (
        students.length === 0 ? (
          <EmptyState title="Select Session, Class & Section" description="Choose a class and section above and click Load Grid to mark attendance." icon={<CalendarCheck className="h-6 w-6" />} />
        ) : (
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Class Attendance Grid</CardTitle>
                <CardDescription className="tabular-nums">
                  {students.length} students · {formatDateBD(dateKey)} · Present {summaryCounts.PRESENT} · Absent {summaryCounts.ABSENT} · Late {summaryCounts.LATE}
                </CardDescription>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={handleMarkAllPresent}>
                Mark All Present
              </Button>
            </CardHeader>
            <CardContent className="divide-y divide-border p-0">
              {students.map((student) => (
                <div key={student._id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-semibold text-foreground">
                      Roll {student.currentEnrollment?.rollNo ?? "—"} — {student.name}
                    </p>
                    <p className="text-xs text-muted-foreground font-mono">{student.studentId}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(["PRESENT", "ABSENT", "LATE", "EXCUSED"] as AttendanceStatus[]).map((status) => {
                      const active = marks[student._id] === status;
                      return (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setMarks((prev) => ({ ...prev, [student._id]: status }))}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-95 ${
                            active ? STATUS_COLORS[status] : "border-border bg-card text-muted-foreground hover:border-border-strong hover:text-foreground"
                          }`}
                        >
                          {status}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )
      ) : records.length === 0 ? (
        <EmptyState title="No attendance records yet" description="Daily attendance marked by your teachers will appear here." icon={<CalendarCheck className="h-6 w-6" />} />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-border bg-card px-4 py-3">
              <p className="text-xs text-muted-foreground">Attendance Rate</p>
              <p className="mt-1 text-xl font-bold text-foreground tabular-nums">
                {Math.round(
                  (records.filter((r) => r.status === "PRESENT" || r.status === "LATE").length /
                    records.length) *
                    100
                )}%
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card px-4 py-3">
              <p className="text-xs text-muted-foreground">Present</p>
              <p className="mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {records.filter((r) => r.status === "PRESENT").length}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card px-4 py-3">
              <p className="text-xs text-muted-foreground">Late</p>
              <p className="mt-1 text-xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                {records.filter((r) => r.status === "LATE").length}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card px-4 py-3">
              <p className="text-xs text-muted-foreground">Absent / Excused</p>
              <p className="mt-1 text-xl font-bold text-foreground tabular-nums">
                {records.filter((r) => r.status === "ABSENT" || r.status === "EXCUSED").length}
              </p>
            </div>
          </div>

          <Card>
            <CardContent className="divide-y divide-border p-0">
              {records.map((rec) => (
                <div key={rec._id} className="flex items-center justify-between px-5 py-3.5 text-sm">
                  <span className="text-foreground tabular-nums">{formatDateBD(rec.dateKey)}</span>
                  <Badge variant={STATUS_VARIANTS[rec.status]}>{rec.status}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
