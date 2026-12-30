"use client";

import * as React from "react";
import { Bell, Clock, Plus, Printer, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";

const DAYS = ["SUN", "MON", "TUE", "WED", "THU"] as const;

interface RoutineSlotItem {
  _id: string; dayOfWeek: (typeof DAYS)[number]; periodNo: number;
  startTime: string; endTime: string; classId?: string; sectionId?: string;
  subjectId: string; teacherId: string; roomNo: string;
}
interface RefOption { _id: string; name: string; classId?: string; isActive?: boolean; isCurrent?: boolean; }

export function RoutineWorkspace({ canEdit = false }: { canEdit?: boolean }) {
  const { toast } = useToast();
  const [slots,     setSlots]     = React.useState<RoutineSlotItem[]>([]);
  const [sessions,  setSessions]  = React.useState<RefOption[]>([]);
  const [classes,   setClasses]   = React.useState<RefOption[]>([]);
  const [sections,  setSections]  = React.useState<RefOption[]>([]);
  const [subjects,  setSubjects]  = React.useState<RefOption[]>([]);
  const [teachers,  setTeachers]  = React.useState<RefOption[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error,     setError]     = React.useState<string | null>(null);
  const [open,      setOpen]      = React.useState(false);
  const [publishConfirmOpen, setPublishConfirmOpen] = React.useState(false);
  const [isPublishingNotice, setIsPublishingNotice] = React.useState(false);
  const [isSaving,  setIsSaving]  = React.useState(false);
  const [filterClassId, setFilterClassId] = React.useState("");
  const [filterSectionId, setFilterSectionId] = React.useState("");

  const [form, setForm] = React.useState({ sessionId: "", classId: "", sectionId: "", dayOfWeek: "SUN", periodNo: "1", startTime: "08:30", endTime: "09:15", subjectId: "", teacherId: "", roomNo: "101" });

  const fetchAll = React.useCallback(async () => {
    const [rRes, sessRes, clsRes, secRes, subRes, tRes] = await Promise.all([
      fetch("/api/v1/academics/routines"), fetch("/api/v1/academics/sessions"),
      fetch("/api/v1/academics/classes"),  fetch("/api/v1/academics/sections"),
      fetch("/api/v1/academics/subjects"), fetch("/api/v1/people/teachers"),
    ]);
    const [rJson, sessJson, clsJson, secJson, subJson, tJson] = await Promise.all([rRes.json(), sessRes.json(), clsRes.json(), secRes.json(), subRes.json(), tRes.json()]);
    if (!rRes.ok || !rJson.success) throw new Error(rJson.error?.message ?? "Failed to load class routine.");
    return {
      slots:    (rJson.data ?? []) as RoutineSlotItem[], sessions: (sessJson.data ?? []) as RefOption[],
      classes:  (clsJson.data ?? []) as RefOption[],     sections: (secJson.data ?? []) as RefOption[],
      subjects: (subJson.data ?? []) as RefOption[],     teachers: (tJson.data?.teachers ?? []) as RefOption[],
    };
  }, []);

  const reload = React.useCallback(async () => {
    setIsLoading(true); setError(null);
    try {
      const d = await fetchAll();
      setSlots(d.slots); setSessions(d.sessions); setClasses(d.classes);
      setSections(d.sections); setSubjects(d.subjects); setTeachers(d.teachers);
      const defaultSessionId = d.sessions.find((s) => s.isCurrent || s.isActive)?._id ?? d.sessions[0]?._id ?? "";
      if (defaultSessionId) {
        setForm((prev) => ({ ...prev, sessionId: prev.sessionId || defaultSessionId }));
      }
    } catch (err) { setError(err instanceof Error ? err.message : "Failed to load routine."); }
    finally { setIsLoading(false); }
  }, [fetchAll]);

  React.useEffect(() => {
    let active = true;
    fetchAll().then((d) => {
      if (!active) return;
      setSlots(d.slots); setSessions(d.sessions); setClasses(d.classes);
      setSections(d.sections); setSubjects(d.subjects); setTeachers(d.teachers);
      const defaultSessionId = d.sessions.find((s) => s.isCurrent || s.isActive)?._id ?? d.sessions[0]?._id ?? "";
      if (defaultSessionId) {
        setForm((prev) => ({ ...prev, sessionId: prev.sessionId || defaultSessionId }));
      }
    }).catch((err) => { if (active) setError(err instanceof Error ? err.message : "Failed to load routine."); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [fetchAll]);

  const subjectMap = React.useMemo(() => new Map(subjects.map((s) => [s._id, s.name])), [subjects]);
  const teacherMap = React.useMemo(() => new Map(teachers.map((t) => [t._id, t.name])), [teachers]);
  const classMap   = React.useMemo(() => new Map(classes.map((c) => [c._id, c.name])), [classes]);
  const sectionMap = React.useMemo(() => new Map(sections.map((s) => [s._id, s.name])), [sections]);

  const filteredSlots = React.useMemo(
    () =>
      slots.filter((s) => {
        if (filterClassId && s.classId !== filterClassId) return false;
        if (filterSectionId && s.sectionId !== filterSectionId) return false;
        return true;
      }),
    [slots, filterClassId, filterSectionId]
  );

  const suggestNextSlotForDay = React.useCallback(
    (day: string) => {
      const sameDay = slots
        .filter((s) => s.dayOfWeek === day)
        .sort((a, b) => a.periodNo - b.periodNo);
      if (sameDay.length === 0) {
        return { periodNo: "1", startTime: "08:30", endTime: "09:15" };
      }
      const last = sameDay[sameDay.length - 1];
      const nextPeriod = Math.min(12, last.periodNo + 1);
      const [h, m] = last.endTime.split(":").map(Number);
      const startTotal = h * 60 + m;
      const endTotal = Math.min(23 * 60 + 55, startTotal + 45);
      const fmt = (mins: number) =>
        `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
      return {
        periodNo: String(nextPeriod),
        startTime: last.endTime,
        endTime: fmt(endTotal),
      };
    },
    [slots]
  );

  const sameDayBooked = React.useMemo(
    () =>
      slots
        .filter((s) => s.dayOfWeek === form.dayOfWeek)
        .sort((a, b) => a.periodNo - b.periodNo),
    [form.dayOfWeek, slots]
  );

  const hasOverlapHint = React.useMemo(() => {
    return sameDayBooked.some(
      (s) =>
        form.startTime < s.endTime &&
        form.endTime > s.startTime &&
        ((form.teacherId && s.teacherId === form.teacherId) ||
          (form.roomNo.trim() && s.roomNo === form.roomNo.trim()) ||
          (form.classId && form.sectionId && s.classId === form.classId && s.sectionId === form.sectionId))
    );
  }, [form.classId, form.endTime, form.roomNo, form.sectionId, form.startTime, form.teacherId, sameDayBooked]);

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault(); setIsSaving(true);
    try {
      const res  = await fetch("/api/v1/academics/routines", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, periodNo: Number(form.periodNo) }) });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Conflict or validation error.");
      toast({ type: "success", title: "Routine slot added" }); setOpen(false); await reload();
    } catch (err) { toast({ type: "error", title: "Routine conflict / error", description: err instanceof Error ? err.message : "Unable to add slot" }); }
    finally { setIsSaving(false); }
  };

  const handleDeleteSlot = async (id: string) => {
    try {
      const res = await fetch(`/api/v1/academics/routines/${id}`, { method: "DELETE" });
      if (res.ok) { toast({ type: "success", title: "Slot removed" }); await reload(); }
    } catch { toast({ type: "error", title: "Failed to remove slot" }); }
  };

  const handlePublishRoutineNotice = async () => {
    setIsPublishingNotice(true);
    try {
      const classLabel = filterClassId ? classMap.get(filterClassId) : "All Classes";
      const res = await fetch("/api/v1/notices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `Updated Class Routine (${classLabel})`,
          content: `The Sunday–Thursday weekly timetable (${filteredSlots.length} scheduled periods) has been published. Please check your Routine tab for timings, subjects, and room numbers.`,
          audience: "ALL",
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message ?? "Could not publish routine notice.");
      }
      toast({ type: "success", title: "Routine announcement published to school" });
      setPublishConfirmOpen(false);
    } catch (err) {
      toast({
        type: "error",
        title: "Publish failed",
        description: err instanceof Error ? err.message : "Error",
      });
    } finally {
      setIsPublishingNotice(false);
    }
  };

  const DAY_LABELS: Record<string, string> = { SUN: "Sunday", MON: "Monday", TUE: "Tuesday", WED: "Wednesday", THU: "Thursday" };

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <PageHeader
          title="Class Routine & Timetable"
          description="Weekly Sunday–Thursday schedule with teacher, room, and section conflict detection."
          actions={
            <>
              <Button variant="outline" size="sm" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print Routine</Button>
              {canEdit && filteredSlots.length > 0 && (
                <Button variant="outline" size="sm" onClick={() => setPublishConfirmOpen(true)}>
                  <Bell className="h-4 w-4" /> Publish Notice
                </Button>
              )}
              {canEdit && (
                <Button
                  size="sm"
                  onClick={() => {
                    const next = suggestNextSlotForDay(form.dayOfWeek);
                    setForm((prev) => ({ ...prev, ...next }));
                    setOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" /> Publish Routine
                </Button>
              )}
            </>
          }
        />
      </div>

      {!canEdit && (
        <div className="rounded-xl border border-border bg-secondary/40 px-4 py-2.5 text-xs text-muted-foreground print:hidden">
          Weekly class timings &amp; rooms are configured and published by your <strong className="text-foreground">School Admin</strong> (under <span className="font-mono text-foreground">Admin → Routine</span>).
        </div>
      )}

      {classes.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 print:hidden">
          <Select
            aria-label="Filter routine by class"
            className="w-44"
            value={filterClassId}
            onChange={(e) => {
              setFilterClassId(e.target.value);
              setFilterSectionId("");
            }}
          >
            <option value="">All Classes</option>
            {classes.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </Select>
          <Select
            aria-label="Filter routine by section"
            className="w-44"
            value={filterSectionId}
            onChange={(e) => setFilterSectionId(e.target.value)}
          >
            <option value="">All Sections</option>
            {sections
              .filter((s) => !filterClassId || s.classId === filterClassId)
              .map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </Select>
        </div>
      )}

      {isLoading ? <TableSkeleton /> : error ? <ErrorState message={error} onRetry={reload} /> : filteredSlots.length === 0 ? (
        <EmptyState
          title="No routine slots configured"
          description={
            canEdit
              ? "Click 'Publish Routine' above to schedule weekly classes with automatic conflict checks."
              : "Managed by your School Admin. Weekly timetable slots will appear here once published."
          }
          icon={<Clock className="h-6 w-6" />}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 print:grid-cols-5">
          {DAYS.map((day) => {
            const daySlots = filteredSlots.filter((s) => s.dayOfWeek === day).sort((a, b) => a.periodNo - b.periodNo);
            return (
              <Card key={day} className="print:shadow-none">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-sm font-bold">{day}</CardTitle>
                    <span className="hidden text-xs text-muted-foreground sm:inline">{DAY_LABELS[day]}</span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {daySlots.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-border py-3 text-center text-xs text-muted-foreground">No periods</p>
                  ) : (
                    daySlots.map((slot) => {
                      const classLabel = slot.classId ? classMap.get(slot.classId) : undefined;
                      const sectionLabel = slot.sectionId ? sectionMap.get(slot.sectionId) : undefined;
                      return (
                        <div key={slot._id} className="group rounded-xl border border-border bg-secondary/40 p-3 text-xs transition-colors hover:border-primary/30 hover:bg-primary/5">
                          <div className="flex items-center justify-between gap-1 mb-1.5">
                            <Badge variant="default" className="text-[10px] px-1.5 py-0">P{slot.periodNo}</Badge>
                            <span className="font-mono text-muted-foreground tabular-nums">{slot.startTime}–{slot.endTime}</span>
                          </div>
                          <p className="font-semibold text-foreground leading-snug">{subjectMap.get(slot.subjectId) ?? "Subject"}</p>
                          {(classLabel || sectionLabel) && (
                            <p className="mt-0.5 text-[11px] font-medium text-primary">
                              {classLabel ?? ""}{sectionLabel ? ` · ${sectionLabel}` : ""}
                            </p>
                          )}
                          <p className="mt-0.5 text-muted-foreground">{teacherMap.get(slot.teacherId) ?? "Teacher"}</p>
                          <p className="text-muted-foreground">Room {slot.roomNo}</p>
                          {canEdit && (
                            <button type="button" onClick={() => void handleDeleteSlot(slot._id)} className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-destructive hover:underline print:hidden opacity-0 group-hover:opacity-100 transition-opacity">
                              <Trash2 className="h-3 w-3" /> Remove
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} title="Publish Routine Period">
        <form onSubmit={handleAddSlot} className="grid gap-3 sm:grid-cols-2">
          <Select value={form.sessionId} onChange={(e) => setForm({ ...form, sessionId: e.target.value })} required>
            <option value="">Select Session</option>
            {sessions.map((o) => <option key={o._id} value={o._id}>{o.name}</option>)}
          </Select>
          <Select value={form.classId} onChange={(e) => setForm({ ...form, classId: e.target.value, sectionId: "", subjectId: "" })} required>
            <option value="">Select Class</option>
            {classes.map((o) => <option key={o._id} value={o._id}>{o.name}</option>)}
          </Select>
          <Select value={form.sectionId} onChange={(e) => setForm({ ...form, sectionId: e.target.value })} required>
            <option value="">Select Section</option>
            {sections.filter((s) => !form.classId || !s.classId || s.classId === form.classId).map((o) => <option key={o._id} value={o._id}>{o.name}</option>)}
          </Select>
          <Select value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })} required>
            <option value="">Select Subject</option>
            {subjects.filter((s) => !form.classId || !s.classId || s.classId === form.classId).map((o) => <option key={o._id} value={o._id}>{o.name}</option>)}
          </Select>
          <Select value={form.teacherId} onChange={(e) => setForm({ ...form, teacherId: e.target.value })} required>
            <option value="">Select Teacher</option>
            {teachers.map((o) => <option key={o._id} value={o._id}>{o.name}</option>)}
          </Select>
          <Select
            value={form.dayOfWeek}
            onChange={(e) => {
              const nextDay = e.target.value;
              const next = suggestNextSlotForDay(nextDay);
              setForm({ ...form, dayOfWeek: nextDay, ...next });
            }}
          >
            {DAYS.map((d) => <option key={d} value={d}>{d} — {DAY_LABELS[d]}</option>)}
          </Select>
          <div className="space-y-1.5"><Label required>Period No</Label><Input type="number" min={1} max={12} value={form.periodNo} onChange={(e) => setForm({ ...form, periodNo: e.target.value })} required /></div>
          <div className="space-y-1.5"><Label required>Room No</Label><Input value={form.roomNo} onChange={(e) => setForm({ ...form, roomNo: e.target.value })} required /></div>
          <div className="space-y-1.5"><Label required>Start Time</Label><Input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} required /></div>
          <div className="space-y-1.5"><Label required>End Time</Label><Input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} required /></div>
          {sameDayBooked.length > 0 && (
            <div className="sm:col-span-2 rounded-lg border border-border bg-secondary/40 px-3 py-2 text-[11px] text-muted-foreground">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  Booked on <strong className="text-foreground">{form.dayOfWeek}</strong>:{" "}
                  {sameDayBooked.map((s) => `P${s.periodNo} (${s.startTime}–${s.endTime})`).join(", ")}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const next = suggestNextSlotForDay(form.dayOfWeek);
                    setForm((prev) => ({ ...prev, ...next }));
                  }}
                  className="font-semibold text-primary hover:underline cursor-pointer"
                >
                  Auto-fill Free Slot
                </button>
              </div>
              {hasOverlapHint && (
                <p className="mt-1 font-medium text-amber-600 dark:text-amber-400">
                  Selected time overlaps an existing period for this teacher, room, or section.
                </p>
              )}
            </div>
          )}
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={isSaving}>Save Period</Button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={publishConfirmOpen}
        onClose={() => setPublishConfirmOpen(false)}
        onConfirm={handlePublishRoutineNotice}
        title="Publish Routine Announcement"
        description={`Notify all Teachers, Students, and Parents in School Notices about the ${filteredSlots.length} scheduled period(s)?`}
        confirmLabel="Publish Notice"
        isLoading={isPublishingNotice}
      />
    </div>
  );
}
