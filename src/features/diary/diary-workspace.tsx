"use client";

import * as React from "react";
import { NotebookPen, Plus, Trash2 } from "lucide-react";
import { formatDateBD, toDhakaDateKey } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";

interface DiaryEntryItem {
  _id: string;
  dateKey: string;
  title: string;
  classwork?: string;
  homework?: string;
  lessonNotes?: string;
  dueDate?: string;
}

interface RefOption {
  _id: string;
  name: string;
  classId?: string;
}

export function DiaryWorkspace({ canPublish = false }: { canPublish?: boolean }) {
  const { toast } = useToast();
  const [entries, setEntries] = React.useState<DiaryEntryItem[]>([]);
  const [sessions, setSessions] = React.useState<RefOption[]>([]);
  const [classes, setClasses] = React.useState<RefOption[]>([]);
  const [sections, setSections] = React.useState<RefOption[]>([]);
  const [subjects, setSubjects] = React.useState<RefOption[]>([]);

  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [deleteId, setDeleteId] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  const [form, setForm] = React.useState({
    sessionId: "",
    classId: "",
    sectionId: "",
    subjectId: "",
    dateKey: toDhakaDateKey(),
    title: "",
    classwork: "",
    homework: "",
    dueDate: "",
  });

  const fetchAll = React.useCallback(async () => {
    const [diaryRes, sessRes, clsRes, secRes, subRes] = await Promise.all([
      fetch("/api/v1/diary"),
      fetch("/api/v1/academics/sessions"),
      fetch("/api/v1/academics/classes"),
      fetch("/api/v1/academics/sections"),
      fetch("/api/v1/academics/subjects"),
    ]);
    const [diaryJson, sessJson, clsJson, secJson, subJson] = await Promise.all([
      diaryRes.json(),
      sessRes.json(),
      clsRes.json(),
      secRes.json(),
      subRes.json(),
    ]);
    if (!diaryRes.ok || !diaryJson.success) {
      throw new Error(diaryJson.error?.message ?? "Failed to load diary entries.");
    }
    return {
      entries: (diaryJson.data ?? []) as DiaryEntryItem[],
      sessions: (sessJson.data ?? []) as RefOption[],
      classes: (clsJson.data ?? []) as RefOption[],
      sections: (secJson.data ?? []) as RefOption[],
      subjects: (subJson.data ?? []) as RefOption[],
    };
  }, []);

  const reload = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const d = await fetchAll();
      setEntries(d.entries);
      setSessions(d.sessions);
      setClasses(d.classes);
      setSections(d.sections);
      setSubjects(d.subjects);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load diary.");
    } finally {
      setIsLoading(false);
    }
  }, [fetchAll]);

  React.useEffect(() => {
    let active = true;
    fetchAll()
      .then((d) => {
        if (!active) return;
        setEntries(d.entries);
        setSessions(d.sessions);
        setClasses(d.classes);
        setSections(d.sections);
        setSubjects(d.subjects);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load diary.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchAll]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await fetch("/api/v1/diary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          dueDate: form.dueDate || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message ?? "Failed to publish diary entry.");
      }
      toast({ type: "success", title: "Digital diary entry published" });
      setCreateOpen(false);
      await reload();
    } catch (err) {
      toast({
        type: "error",
        title: "Publish failed",
        description: err instanceof Error ? err.message : "Validation error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setIsSaving(true);
    try {
      const res = await fetch(`/api/v1/diary/${deleteId}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message ?? "Delete failed.");
      }
      toast({ type: "success", title: "Diary entry deleted" });
      setDeleteId(null);
      await reload();
    } catch (err) {
      toast({
        type: "error",
        title: "Delete failed",
        description: err instanceof Error ? err.message : "Unable to delete",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Digital Diary & Homework"
        description={
          canPublish
            ? "Publish daily classwork, homework, and due dates for your assigned classes."
            : "View daily classwork and homework assigned to your class."
        }
        actions={
          canPublish ? (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Publish Diary
            </Button>
          ) : undefined
        }
      />

      {isLoading ? (
        <LoadingState message="Loading digital diary..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : entries.length === 0 ? (
        <EmptyState
          title="No diary entries yet"
          description="Published classwork and homework entries will appear here."
          icon={<NotebookPen className="h-6 w-6" />}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {entries.map((entry, i) => (
            <Card
              key={entry._id}
              className="card-interactive hover:border-primary/30 animate-fade-up"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <Badge variant="outline" className="font-mono text-xs">
                      {formatDateBD(entry.dateKey)}
                    </Badge>
                    <CardTitle className="mt-2 text-base leading-snug">{entry.title}</CardTitle>
                    {entry.dueDate && (
                      <CardDescription className="mt-1 font-medium text-warning">
                        Due: {formatDateBD(entry.dueDate)}
                      </CardDescription>
                    )}
                  </div>
                  {canPublish && (
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Delete diary entry"
                      className="shrink-0 text-muted-foreground hover:text-destructive"
                      onClick={() => setDeleteId(entry._id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {entry.classwork && (
                  <div className="rounded-xl bg-secondary/50 p-3">
                    <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Classwork
                    </p>
                    <p className="whitespace-pre-wrap leading-relaxed">{entry.classwork}</p>
                  </div>
                )}
                {entry.homework && (
                  <div className="rounded-xl bg-primary/5 p-3">
                    <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-primary/70">
                      Homework
                    </p>
                    <p className="whitespace-pre-wrap leading-relaxed">{entry.homework}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Publish Digital Diary Entry"
      >
        <form onSubmit={handlePublish} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Session</Label>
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
            </div>
            <div className="space-y-1.5">
              <Label>Class</Label>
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
            </div>
            <div className="space-y-1.5">
              <Label>Section</Label>
              <Select
                value={form.sectionId}
                onChange={(e) => setForm({ ...form, sectionId: e.target.value })}
                required
              >
                <option value="">Select Section</option>
                {sections
                  .filter((sec) => !form.classId || sec.classId === form.classId)
                  .map((sec) => (
                    <option key={sec._id} value={sec._id}>
                      {sec.name}
                    </option>
                  ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Subject</Label>
              <Select
                value={form.subjectId}
                onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
                required
              >
                <option value="">Select Subject</option>
                {subjects
                  .filter((sub) => !form.classId || sub.classId === form.classId)
                  .map((sub) => (
                    <option key={sub._id} value={sub._id}>
                      {sub.name}
                    </option>
                  ))}
              </Select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label required>Diary Date</Label>
              <Input
                type="date"
                value={form.dateKey}
                onChange={(e) => setForm({ ...form, dateKey: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Homework Due Date</Label>
              <Input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label required>Topic / Title</Label>
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Chapter 3: Fractions & Decimals"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label>Classwork</Label>
            <Textarea
              value={form.classwork}
              onChange={(e) => setForm({ ...form, classwork: e.target.value })}
              placeholder="Solved Exercise 3.1 (Q1–Q5)"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Homework</Label>
            <Textarea
              value={form.homework}
              onChange={(e) => setForm({ ...form, homework: e.target.value })}
              placeholder="Complete Q6–Q10 in homework notebook"
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSaving}>
              Publish
            </Button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Diary Entry"
        description="Are you sure you want to remove this diary entry?"
        confirmLabel="Delete"
        isLoading={isSaving}
      />
    </div>
  );
}
