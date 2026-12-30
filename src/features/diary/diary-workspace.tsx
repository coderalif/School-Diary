"use client";

import * as React from "react";
import { CheckCircle2, Circle, Mic, MicOff, NotebookPen, Plus, Search, Trash2 } from "lucide-react";
import { formatDateBD, toDhakaDateKey } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";

interface DiaryEntryItem {
  _id: string; dateKey: string; title: string;
  classId?: string; sectionId?: string; subjectId?: string;
  classwork?: string; homework?: string; lessonNotes?: string; dueDate?: string;
}
interface RefOption { _id: string; name: string; classId?: string; isActive?: boolean; isCurrent?: boolean; }

export function DiaryWorkspace({ canPublish = false }: { canPublish?: boolean }) {
  const { toast } = useToast();
  const [entries,  setEntries]  = React.useState<DiaryEntryItem[]>([]);
  const [sessions, setSessions] = React.useState<RefOption[]>([]);
  const [classes,  setClasses]  = React.useState<RefOption[]>([]);
  const [sections, setSections] = React.useState<RefOption[]>([]);
  const [subjects, setSubjects] = React.useState<RefOption[]>([]);
  const [isLoading,setIsLoading]= React.useState(true);
  const [error,    setError]    = React.useState<string | null>(null);
  const [createOpen,setCreateOpen]= React.useState(false);
  const [deleteId, setDeleteId] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [filterSubjectId, setFilterSubjectId] = React.useState("");
  const [homeworkOnly, setHomeworkOnly] = React.useState(false);
  const [doneIds, setDoneIds] = React.useState<Record<string, boolean>>({});
  const [dictating, setDictating] = React.useState(false);
  const [dictateLang, setDictateLang] = React.useState<"bn-BD" | "en-US">("bn-BD");
  const recRef = React.useRef<{ start: () => void; stop: () => void } | null>(null);

  const toggleVoiceHomework = () => {
    if (dictating) {
      recRef.current?.stop();
      setDictating(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
    };
    const SpeechRec = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!SpeechRec) {
      toast({
        type: "error",
        title: "Voice dictation unsupported",
        description: "Please use Chrome or Edge for Bangla/English voice-to-diary.",
      });
      return;
    }
    const rec = new SpeechRec();
    rec.lang = dictateLang;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const text = event.results[0]?.[0]?.transcript?.trim() ?? "";
      if (text) {
        setForm((prev) => ({
          ...prev,
          homework: prev.homework ? `${prev.homework}\n${text}` : text,
        }));
      }
    };
    rec.onerror = () => setDictating(false);
    rec.onend = () => setDictating(false);
    recRef.current = rec;
    setDictating(true);
    rec.start();
  };

  React.useEffect(() => {
    if (canPublish) return;
    queueMicrotask(() => {
      try {
        const raw = window.localStorage.getItem("sd_hw_done_v1");
        if (raw) {
          const parsed = JSON.parse(raw) as Record<string, boolean>;
          if (parsed && typeof parsed === "object") setDoneIds(parsed);
        }
      } catch {
        // Ignore malformed local state
      }
    });
  }, [canPublish]);

  const toggleHomeworkDone = (id: string) => {
    setDoneIds((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      if (!next[id]) delete next[id];
      try {
        window.localStorage.setItem("sd_hw_done_v1", JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  const [form, setForm] = React.useState({
    sessionId: "", classId: "", sectionId: "", subjectId: "",
    dateKey: toDhakaDateKey(), title: "", classwork: "", homework: "", dueDate: "",
  });

  const fetchAll = React.useCallback(async () => {
    const [diaryRes, sessRes, clsRes, secRes, subRes] = await Promise.all([
      fetch("/api/v1/diary"), fetch("/api/v1/academics/sessions"),
      fetch("/api/v1/academics/classes"), fetch("/api/v1/academics/sections"),
      fetch("/api/v1/academics/subjects"),
    ]);
    const [diaryJson, sessJson, clsJson, secJson, subJson] = await Promise.all([
      diaryRes.json(), sessRes.json(), clsRes.json(), secRes.json(), subRes.json(),
    ]);
    if (!diaryRes.ok || !diaryJson.success) throw new Error(diaryJson.error?.message ?? "Failed to load diary entries.");
    return {
      entries:  (diaryJson.data ?? []) as DiaryEntryItem[],
      sessions: (sessJson.data  ?? []) as RefOption[],
      classes:  (clsJson.data   ?? []) as RefOption[],
      sections: (secJson.data   ?? []) as RefOption[],
      subjects: (subJson.data   ?? []) as RefOption[],
    };
  }, []);

  const reload = React.useCallback(async () => {
    setIsLoading(true); setError(null);
    try {
      const d = await fetchAll();
      setEntries(d.entries); setSessions(d.sessions); setClasses(d.classes); setSections(d.sections); setSubjects(d.subjects);
    } catch (err) { setError(err instanceof Error ? err.message : "Failed to load diary."); }
    finally { setIsLoading(false); }
  }, [fetchAll]);

  React.useEffect(() => {
    let active = true;
    fetchAll().then((d) => {
      if (!active) return;
      setEntries(d.entries); setSessions(d.sessions); setClasses(d.classes); setSections(d.sections); setSubjects(d.subjects);
      const defaultSessionId = d.sessions.find((s) => s.isCurrent || s.isActive)?._id ?? d.sessions[0]?._id ?? "";
      const sp = canPublish && typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
      const draftTitle = sp?.get("draftTitle");
      const draftBody = sp?.get("draftBody");
      setForm((prev) => ({
        ...prev,
        sessionId: prev.sessionId || defaultSessionId,
        title: draftTitle ?? prev.title,
        homework: draftBody ?? prev.homework,
      }));
      if (draftTitle || draftBody) {
        setCreateOpen(true);
      }
    }).catch((err) => { if (active) setError(err instanceof Error ? err.message : "Failed to load diary."); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [canPublish, fetchAll]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault(); setIsSaving(true);
    try {
      const res  = await fetch("/api/v1/diary", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, dueDate: form.dueDate || undefined }) });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed to publish diary entry.");
      toast({ type: "success", title: "Digital diary entry published" });
      setCreateOpen(false); await reload();
    } catch (err) { toast({ type: "error", title: "Publish failed", description: err instanceof Error ? err.message : "Validation error" }); }
    finally { setIsSaving(false); }
  };

  const handleDelete = async () => {
    if (!deleteId) return; setIsSaving(true);
    try {
      const res  = await fetch(`/api/v1/diary/${deleteId}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Delete failed.");
      toast({ type: "success", title: "Diary entry deleted" }); setDeleteId(null); await reload();
    } catch (err) { toast({ type: "error", title: "Delete failed", description: err instanceof Error ? err.message : "Unable to delete" }); }
    finally { setIsSaving(false); }
  };

  const classNameById   = React.useMemo(() => new Map(classes.map((c) => [c._id, c.name])), [classes]);
  const sectionNameById = React.useMemo(() => new Map(sections.map((s) => [s._id, s.name])), [sections]);
  const subjectNameById = React.useMemo(() => new Map(subjects.map((s) => [s._id, s.name])), [subjects]);

  const todayKey = toDhakaDateKey();
  const homeworkStats = React.useMemo(() => {
    const withHw = entries.filter((e) => Boolean(e.homework?.trim()));
    const completed = withHw.filter((e) => Boolean(doneIds[e._id])).length;
    return { total: withHw.length, completed, pending: Math.max(0, withHw.length - completed) };
  }, [doneIds, entries]);
  const filteredEntries = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((e) => {
      if (filterSubjectId && e.subjectId !== filterSubjectId) return false;
      if (homeworkOnly && !e.homework?.trim()) return false;
      if (q) {
        const subName = e.subjectId ? subjectNameById.get(e.subjectId)?.toLowerCase() ?? "" : "";
        const haystack = `${e.title} ${e.classwork ?? ""} ${e.homework ?? ""} ${subName}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [entries, filterSubjectId, homeworkOnly, searchQuery, subjectNameById]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Digital Diary & Homework"
        description={canPublish ? "Publish daily classwork, homework, and due dates for your assigned classes." : "View daily classwork and homework assigned to your class."}
        actions={canPublish ? (
          <Button size="sm" onClick={() => setCreateOpen(true)}><Plus className="h-4 w-4" /> Publish Diary</Button>
        ) : undefined}
      />

      {isLoading ? <TableSkeleton /> : error ? <ErrorState message={error} onRetry={reload} /> : entries.length === 0 ? (
        <EmptyState title="No diary entries yet" description="Published classwork and homework entries will appear here." icon={<NotebookPen className="h-6 w-6" />} />
      ) : (
        <div className="space-y-4">
          {!canPublish && homeworkStats.total > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-xs">
              <span className="font-medium text-muted-foreground">
                Homework Progress:{" "}
                <strong className="text-foreground tabular-nums">{homeworkStats.completed}/{homeworkStats.total}</strong> completed
              </span>
              <div className="flex items-center gap-2">
                <Badge variant={homeworkStats.pending === 0 ? "success" : "warning"} className="tabular-nums">
                  {homeworkStats.pending === 0 ? "All caught up!" : `${homeworkStats.pending} Pending`}
                </Badge>
              </div>
            </div>
          )}

          {/* Smart Search & Subject Filter */}
          <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-card p-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search diary topic, homework, or subject..."
                aria-label="Search diary entries"
                className="pl-9"
              />
            </div>
            <Select
              aria-label="Filter by subject"
              value={filterSubjectId}
              onChange={(e) => setFilterSubjectId(e.target.value)}
              className="sm:w-48"
            >
              <option value="">All Subjects</option>
              {subjects.map((s) => (
                <option key={s._id} value={s._id}>{s.name}</option>
              ))}
            </Select>
            <button
              type="button"
              onClick={() => setHomeworkOnly((v) => !v)}
              className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                homeworkOnly
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-background text-muted-foreground hover:text-foreground"
              }`}
            >
              Homework Only
            </button>
          </div>

          {filteredEntries.length === 0 ? (
            <EmptyState
              title="No matching diary entries"
              description="Try clearing your search or subject filter."
              icon={<NotebookPen className="h-6 w-6" />}
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredEntries.map((entry) => {
                const subjectLabel = entry.subjectId ? subjectNameById.get(entry.subjectId) : undefined;
                const classLabel   = entry.classId ? classNameById.get(entry.classId) : undefined;
                const sectionLabel = entry.sectionId ? sectionNameById.get(entry.sectionId) : undefined;
                const dueKey = entry.dueDate ? toDhakaDateKey(entry.dueDate) : null;
                const dueState = dueKey
                  ? dueKey === todayKey
                    ? { label: "Due Today", variant: "warning" as const }
                    : dueKey < todayKey
                      ? { label: `Past Due (${formatDateBD(entry.dueDate!)})`, variant: "destructive" as const }
                      : { label: `Due ${formatDateBD(entry.dueDate!)}`, variant: "outline" as const }
                  : null;
                return (
                  <Card key={entry._id} className="card-interactive hover:border-primary/30">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant="outline" className="tabular-nums">{formatDateBD(entry.dateKey)}</Badge>
                            {subjectLabel && <Badge variant="default">{subjectLabel}</Badge>}
                            {classLabel && (
                              <Badge variant="secondary">
                                {classLabel}{sectionLabel ? ` · ${sectionLabel}` : ""}
                              </Badge>
                            )}
                            {dueState && (
                              <Badge variant={dueState.variant} className="tabular-nums">
                                {dueState.label}
                              </Badge>
                            )}
                          </div>
                          <CardTitle className="text-base leading-snug">{entry.title}</CardTitle>
                        </div>
                        {canPublish && (
                          <Button size="icon" variant="ghost" aria-label="Delete diary entry" className="shrink-0 text-muted-foreground hover:text-destructive" onClick={() => setDeleteId(entry._id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                      {entry.classwork && (
                        <div className="rounded-xl bg-secondary/50 px-4 py-3">
                          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Classwork</p>
                          <p className="whitespace-pre-wrap leading-relaxed">{entry.classwork}</p>
                        </div>
                      )}
                      {entry.homework && (
                        <div className={`rounded-xl px-4 py-3 border ${doneIds[entry._id] ? "border-emerald-500/30 bg-emerald-500/[0.06]" : "border-primary/15 bg-primary/5"}`}>
                          <div className="mb-1 flex items-center justify-between gap-2">
                            <p className={`text-xs font-semibold uppercase tracking-wide ${doneIds[entry._id] ? "text-emerald-600 dark:text-emerald-400" : "text-primary/70"}`}>
                              Homework {doneIds[entry._id] ? "· Completed" : ""}
                            </p>
                            {!canPublish && (
                              <button
                                type="button"
                                onClick={() => toggleHomeworkDone(entry._id)}
                                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                                  doneIds[entry._id]
                                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                    : "border border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
                                }`}
                              >
                                {doneIds[entry._id] ? (
                                  <><CheckCircle2 className="h-3 w-3" /> Done</>
                                ) : (
                                  <><Circle className="h-3 w-3" /> Mark Done</>
                                )}
                              </button>
                            )}
                          </div>
                          <p className={`whitespace-pre-wrap leading-relaxed ${doneIds[entry._id] ? "line-through opacity-75" : ""}`}>
                            {entry.homework}
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} title="Publish Digital Diary Entry">
        <form onSubmit={handlePublish} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Select value={form.sessionId} onChange={(e) => setForm({ ...form, sessionId: e.target.value })} required>
              <option value="">Select Session</option>
              {sessions.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
            </Select>
            <Select value={form.classId} onChange={(e) => setForm({ ...form, classId: e.target.value })} required>
              <option value="">Select Class</option>
              {classes.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </Select>
            <Select value={form.sectionId} onChange={(e) => setForm({ ...form, sectionId: e.target.value })} required>
              <option value="">Select Section</option>
              {sections.filter((s) => !form.classId || s.classId === form.classId).map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
            </Select>
            <Select value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })} required>
              <option value="">Select Subject</option>
              {subjects.filter((s) => !form.classId || s.classId === form.classId).map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
            </Select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label required>Diary Date</Label>
              <Input type="date" value={form.dateKey} onChange={(e) => setForm({ ...form, dateKey: e.target.value })} required />
            </div>
            <div className="space-y-1.5">
              <Label>Homework Due Date</Label>
              <Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label required>Topic / Title</Label>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Chapter 3: Fractions & Decimals" required />
          </div>
          <div className="space-y-1.5">
            <Label>Classwork</Label>
            <Textarea value={form.classwork} onChange={(e) => setForm({ ...form, classwork: e.target.value })} placeholder="Solved Exercise 3.1 (Q1–Q5)" />
          </div>
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label>Homework</Label>
              <div className="flex items-center gap-1.5">
                <select
                  aria-label="Voice language"
                  value={dictateLang}
                  onChange={(e) => setDictateLang(e.target.value as "bn-BD" | "en-US")}
                  className="h-7 rounded-md border border-border bg-background px-2 text-[11px] text-foreground"
                >
                  <option value="bn-BD">বাংলা Voice</option>
                  <option value="en-US">English Voice</option>
                </select>
                <Button
                  type="button"
                  size="sm"
                  variant={dictating ? "destructive" : "outline"}
                  onClick={toggleVoiceHomework}
                  className="h-7 px-2.5 text-[11px]"
                >
                  {dictating ? <><MicOff className="h-3 w-3" /> Stop</> : <><Mic className="h-3 w-3" /> Dictate</>}
                </Button>
              </div>
            </div>
            <Textarea value={form.homework} onChange={(e) => setForm({ ...form, homework: e.target.value })} placeholder="Type or click Dictate to speak in বাংলা or English" />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={isSaving}>Publish</Button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog open={Boolean(deleteId)} onClose={() => setDeleteId(null)} onConfirm={handleDelete} title="Delete Diary Entry" description="Are you sure you want to remove this diary entry?" confirmLabel="Delete" isLoading={isSaving} />
    </div>
  );
}
