"use client";

import * as React from "react";
import { Plus, Printer, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";

const DAYS = ["SUN", "MON", "TUE", "WED", "THU"] as const;

interface RoutineSlotItem {
  _id: string;
  dayOfWeek: (typeof DAYS)[number];
  periodNo: number;
  startTime: string;
  endTime: string;
  subjectId: string;
  teacherId: string;
  roomNo: string;
}

interface RefOption {
  _id: string;
  name: string;
  classId?: string;
}

export function RoutineWorkspace({ canEdit = false }: { canEdit?: boolean }) {
  const { toast } = useToast();
  const [slots, setSlots] = React.useState<RoutineSlotItem[]>([]);
  const [sessions, setSessions] = React.useState<RefOption[]>([]);
  const [classes, setClasses] = React.useState<RefOption[]>([]);
  const [sections, setSections] = React.useState<RefOption[]>([]);
  const [subjects, setSubjects] = React.useState<RefOption[]>([]);
  const [teachers, setTeachers] = React.useState<RefOption[]>([]);

  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [open, setOpen] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);

  const [form, setForm] = React.useState({
    sessionId: "",
    classId: "",
    sectionId: "",
    dayOfWeek: "SUN",
    periodNo: "1",
    startTime: "08:30",
    endTime: "09:15",
    subjectId: "",
    teacherId: "",
    roomNo: "101",
  });

  const fetchAll = React.useCallback(async () => {
    const [rRes, sessRes, clsRes, secRes, subRes, tRes] = await Promise.all([
      fetch("/api/v1/academics/routines"),
      fetch("/api/v1/academics/sessions"),
      fetch("/api/v1/academics/classes"),
      fetch("/api/v1/academics/sections"),
      fetch("/api/v1/academics/subjects"),
      fetch("/api/v1/people/teachers"),
    ]);
    const [rJson, sessJson, clsJson, secJson, subJson, tJson] = await Promise.all([
      rRes.json(),
      sessRes.json(),
      clsRes.json(),
      secRes.json(),
      subRes.json(),
      tRes.json(),
    ]);
    if (!rRes.ok || !rJson.success) {
      throw new Error(rJson.error?.message ?? "Failed to load class routine.");
    }
    return {
      slots: (rJson.data ?? []) as RoutineSlotItem[],
      sessions: (sessJson.data ?? []) as RefOption[],
      classes: (clsJson.data ?? []) as RefOption[],
      sections: (secJson.data ?? []) as RefOption[],
      subjects: (subJson.data ?? []) as RefOption[],
      teachers: (tJson.data?.teachers ?? []) as RefOption[],
    };
  }, []);

  const reload = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const d = await fetchAll();
      setSlots(d.slots);
      setSessions(d.sessions);
      setClasses(d.classes);
      setSections(d.sections);
      setSubjects(d.subjects);
      setTeachers(d.teachers);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load routine.");
    } finally {
      setIsLoading(false);
    }
  }, [fetchAll]);

  React.useEffect(() => {
    let active = true;
    fetchAll()
      .then((d) => {
        if (!active) return;
        setSlots(d.slots);
        setSessions(d.sessions);
        setClasses(d.classes);
        setSections(d.sections);
        setSubjects(d.subjects);
        setTeachers(d.teachers);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load routine.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchAll]);

  const subjectMap = React.useMemo(
    () => new Map(subjects.map((s) => [s._id, s.name])),
    [subjects]
  );
  const teacherMap = React.useMemo(
    () => new Map(teachers.map((t) => [t._id, t.name])),
    [teachers]
  );

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await fetch("/api/v1/academics/routines", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, periodNo: Number(form.periodNo) }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message ?? "Conflict or validation error.");
      }
      toast({ type: "success", title: "Routine slot added" });
      setOpen(false);
      await reload();
    } catch (err) {
      toast({
        type: "error",
        title: "Routine conflict / error",
        description: err instanceof Error ? err.message : "Unable to add slot",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteSlot = async (id: string) => {
    try {
      const res = await fetch(`/api/v1/academics/routines/${id}`, { method: "DELETE" });
      if (res.ok) {
        toast({ type: "success", title: "Slot removed" });
        await reload();
      }
    } catch {
      toast({ type: "error", title: "Failed to remove slot" });
    }
  };

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <PageHeader
          title="Class Routine & Timetable"
          description="Weekly Sunday–Thursday schedule with teacher, room, and section conflict detection."
          actions={
            <>
              <Button variant="outline" size="sm" onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                Print Routine
              </Button>
              {canEdit && (
                <Button size="sm" onClick={() => setOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Add Period
                </Button>
              )}
            </>
          }
        />
      </div>

      {isLoading ? (
        <LoadingState message="Loading class routine..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : slots.length === 0 ? (
        <EmptyState
          title="No routine slots configured"
          description="Add weekly periods to build the class timetable."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 print:grid-cols-5">
          {DAYS.map((day) => {
            const daySlots = slots
              .filter((s) => s.dayOfWeek === day)
              .sort((a, b) => a.periodNo - b.periodNo);

            return (
              <Card key={day} className="print:shadow-none">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold">{day}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {daySlots.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No periods</p>
                  ) : (
                    daySlots.map((slot) => (
                      <div
                        key={slot._id}
                        className="rounded-md border border-border bg-secondary/40 p-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <Badge variant="outline">P{slot.periodNo}</Badge>
                          <span className="text-muted-foreground">
                            {slot.startTime}–{slot.endTime}
                          </span>
                        </div>
                        <p className="mt-1.5 font-semibold text-foreground">
                          {subjectMap.get(slot.subjectId) ?? "Subject"}
                        </p>
                        <p className="text-muted-foreground">
                          {teacherMap.get(slot.teacherId) ?? "Teacher"} • Room {slot.roomNo}
                        </p>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteSlot(slot._id)}
                            className="mt-1 inline-flex items-center gap-1 text-[11px] text-destructive hover:underline print:hidden"
                          >
                            <Trash2 className="h-3 w-3" />
                            Remove
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} title="Add Routine Period">
        <form onSubmit={handleAddSlot} className="grid gap-3 sm:grid-cols-2">
          <Select
            value={form.sessionId}
            onChange={(e) => setForm({ ...form, sessionId: e.target.value })}
            required
          >
            <option value="">Select Session</option>
            {sessions.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name}
              </option>
            ))}
          </Select>
          <Select
            value={form.classId}
            onChange={(e) => setForm({ ...form, classId: e.target.value })}
            required
          >
            <option value="">Select Class</option>
            {classes.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Select
            value={form.sectionId}
            onChange={(e) => setForm({ ...form, sectionId: e.target.value })}
            required
          >
            <option value="">Select Section</option>
            {sections.map((sec) => (
              <option key={sec._id} value={sec._id}>
                {sec.name}
              </option>
            ))}
          </Select>
          <Select
            value={form.subjectId}
            onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
            required
          >
            <option value="">Select Subject</option>
            {subjects.map((sub) => (
              <option key={sub._id} value={sub._id}>
                {sub.name}
              </option>
            ))}
          </Select>
          <Select
            value={form.teacherId}
            onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
            required
          >
            <option value="">Select Teacher</option>
            {teachers.map((t) => (
              <option key={t._id} value={t._id}>
                {t.name}
              </option>
            ))}
          </Select>
          <Select
            value={form.dayOfWeek}
            onChange={(e) => setForm({ ...form, dayOfWeek: e.target.value })}
          >
            {DAYS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </Select>
          <div className="space-y-1">
            <Label required>Period No</Label>
            <Input
              type="number"
              min={1}
              max={12}
              value={form.periodNo}
              onChange={(e) => setForm({ ...form, periodNo: e.target.value })}
              required
            />
          </div>
          <div className="space-y-1">
            <Label required>Room No</Label>
            <Input
              value={form.roomNo}
              onChange={(e) => setForm({ ...form, roomNo: e.target.value })}
              required
            />
          </div>
          <div className="space-y-1">
            <Label required>Start Time</Label>
            <Input
              type="time"
              value={form.startTime}
              onChange={(e) => setForm({ ...form, startTime: e.target.value })}
              required
            />
          </div>
          <div className="space-y-1">
            <Label required>End Time</Label>
            <Input
              type="time"
              value={form.endTime}
              onChange={(e) => setForm({ ...form, endTime: e.target.value })}
              required
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSaving}>
              Save Period
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
