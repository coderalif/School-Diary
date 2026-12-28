"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Copy,
  FileText,
  Loader2,
  Mic,
  MicOff,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { ROLE_METADATA, type UserRole } from "@/types/roles";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import type { SchoolAssistantResult } from "@/modules/ai/assistant-core";

const SUGGESTED_PROMPTS: Record<UserRole, { ask: string[]; draft?: string[] }> = {
  school_admin: {
    ask: [
      "Show me today's attendance summary",
      "Which sections have not marked attendance today?",
    ],
    draft: [
      "Draft a notice about upcoming examinations",
    ],
  },
  teacher: {
    ask: [
      "Summarize today's attendance and diary status",
      "আমার আজকের ক্লাস রুটিন দেখাও",
    ],
    draft: [
      "Draft homework and a parent reminder for tomorrow",
    ],
  },
  student: {
    ask: [
      "Amar ajker homework ki ki?",
      "Show my attendance and upcoming exam results",
      "আমার ক্লাস রুটিন ও নোটিশ দেখাও",
    ],
  },
  parent: {
    ask: [
      "Amar sontaner homework o attendance ki obostha?",
      "Show my child's fee due and recent results",
      "সাম্প্রতিক স্কুল নোটিশগুলো দেখাও",
    ],
  },
  accountant: {
    ask: [
      "Show BDT fee collection summary",
      "Pending fee approvals দেখাও",
    ],
  },
  super_admin: {
    ask: ["Show multi-school platform overview"],
  },
  principal: { ask: ["Show school operations summary"] },
  receptionist: { ask: ["Show recent school notices"] },
  librarian: { ask: ["Show school summary"] },
  activity_coordinator: { ask: ["Show school announcements"] },
};

interface ChatTurn {
  id: string;
  question: string;
  response?: SchoolAssistantResult;
  error?: string;
}

interface ChildOption {
  _id: string;
  studentId: string;
  name: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function SchoolAssistantDrawer({ role }: { role: UserRole }) {
  const { toast } = useToast();
  const [open, setOpen] = React.useState(false);
  const [input, setInput] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [listening, setListening] = React.useState(false);
  const [turns, setTurns] = React.useState<ChatTurn[]>([]);
  const [children, setChildren] = React.useState<ChildOption[]>([]);
  const [selectedChildId, setSelectedChildId] = React.useState("");
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [expandedEvidence, setExpandedEvidence] = React.useState<Record<string, boolean>>({});
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const nextIdRef = React.useRef(1);
  const recognitionRef = React.useRef<SpeechRecognitionInstance | null>(null);

  const roleMeta = ROLE_METADATA[role];
  const promptGroups = SUGGESTED_PROMPTS[role] ?? { ask: [] };

  React.useEffect(() => {
    if (!open || role !== "parent" || children.length > 0) return;
    let active = true;
    fetch("/api/v1/people/students?limit=20")
      .then((r) => r.json())
      .then((json) => {
        if (!active || !json.success) return;
        const items = (json.data?.items ?? []) as ChildOption[];
        setChildren(items);
        if (items[0]?._id) setSelectedChildId((curr) => curr || items[0]._id);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open, role, children.length]);

  React.useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [open, turns, busy]);

  React.useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const askAssistant = async (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (question.length < 2 || busy) return;

    const turnId = `turn-${nextIdRef.current++}`;
    setTurns((prev) => [...prev, { id: turnId, question }]);
    setInput("");
    setBusy(true);

    try {
      const historyPayload = turns
        .filter((t) => Boolean(t.response))
        .slice(-3)
        .flatMap((t) => [
          { role: "user" as const, text: t.question.slice(0, 600) },
          { role: "assistant" as const, text: t.response!.output.answer.slice(0, 600) },
        ]);

      const payload: {
        question: string;
        studentId?: string;
        history?: Array<{ role: "user" | "assistant"; text: string }>;
      } = { question };
      if (historyPayload.length > 0) payload.history = historyPayload;
      if (role === "parent" && selectedChildId) {
        payload.studentId = selectedChildId;
      }
      const res = await fetch("/api/v1/agents/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        const msg =
          res.status === 429
            ? "Daily AI quota reached for today. Verified records remain accessible in each module."
            : json.error?.message ?? "Assistant could not process this request.";
        setTurns((prev) =>
          prev.map((t) => (t.id === turnId ? { ...t, error: msg } : t))
        );
        return;
      }
      setTurns((prev) =>
        prev.map((t) =>
          t.id === turnId ? { ...t, response: json.data as SchoolAssistantResult } : t
        )
      );
    } catch {
      setTurns((prev) =>
        prev.map((t) =>
          t.id === turnId ? { ...t, error: "Network error. Please try again." } : t
        )
      );
    } finally {
      setBusy(false);
    }
  };

  const toggleVoiceInput = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!SpeechRec) {
      toast({
        type: "error",
        title: "Voice input unsupported",
        description: "Your browser does not support voice recognition. Please type your question.",
      });
      return;
    }

    const rec = new SpeechRec();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const spoken = event.results[0]?.[0]?.transcript ?? "";
      if (spoken.trim()) {
        setInput((prev) => (prev ? `${prev} ${spoken.trim()}` : spoken.trim()));
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const handleCopy = (id: string, text: string, label: string) => {
    void navigator.clipboard?.writeText(text);
    setCopiedId(id);
    toast({ type: "success", title: label });
    setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
  };

  const buildDraftEditorLink = (draft: NonNullable<SchoolAssistantResult["output"]["draft"]>) => {
    const params = new URLSearchParams({
      draftTitle: draft.title.slice(0, 120),
      draftBody: draft.body.slice(0, 800),
    });
    if (draft.kind === "notice" && (role === "school_admin" || role === "teacher")) {
      const base = role === "school_admin" ? "/admin/notices" : "/teacher/notices";
      return { label: "Open in Notice Editor", href: `${base}?${params.toString()}` };
    }
    if ((draft.kind === "diary" || draft.kind === "lesson") && (role === "teacher" || role === "school_admin")) {
      const base = role === "school_admin" ? "/admin/diary" : "/teacher/diary";
      return { label: "Open in Diary Editor", href: `${base}?${params.toString()}` };
    }
    return null;
  };

  return (
    <>
      {/* Floating Trigger */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="print:hidden fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:bg-primary/90 active:scale-95 cursor-pointer"
        aria-label="Open School Diary AI Assistant"
      >
        <Sparkles className="h-4 w-4" aria-hidden="true" />
        <span>School AI</span>
      </button>

      {/* Slide-Over Assistant Drawer */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end print:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="School Diary AI Assistant"
        >
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-xs"
            onClick={() => setOpen(false)}
          />

          <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-border bg-card shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-foreground">
                    School Diary Assistant
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {roleMeta.label} · English / বাংলা / Banglish
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {turns.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setTurns([])}
                    className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                    title="Clear conversation"
                    aria-label="Clear conversation"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                  aria-label="Close assistant"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Parent Child Selector */}
            {role === "parent" && children.length > 1 && (
              <div className="flex items-center justify-between gap-2 border-b border-border bg-secondary/35 px-5 py-2.5 text-xs">
                <span className="font-medium text-muted-foreground">Child:</span>
                <Select
                  aria-label="Select child for assistant"
                  className="h-8 max-w-[240px] text-xs"
                  value={selectedChildId}
                  onChange={(e) => setSelectedChildId(e.target.value)}
                >
                  {children.map((ch) => (
                    <option key={ch._id} value={ch._id}>
                      {ch.name} ({ch.studentId})
                    </option>
                  ))}
                </Select>
              </div>
            )}

            {/* Body */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-4">
              {turns.length === 0 ? (
                <div className="space-y-4">
                  <div className="rounded-xl border border-border bg-secondary/40 p-4 text-sm">
                    <p className="font-semibold text-foreground">
                      {roleMeta.label} AI Assistant
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      Ask questions in plain English, বাংলা, or Banglish. Drafts open directly in your official editor for final review before publishing.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Check Records &amp; Insights
                    </p>
                    <div className="flex flex-col gap-2">
                      {promptGroups.ask.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => void askAssistant(prompt)}
                          className="rounded-xl border border-border bg-background px-3.5 py-2.5 text-left text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-secondary/60 cursor-pointer"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>

                  {promptGroups.draft && promptGroups.draft.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Draft &amp; Prepare
                      </p>
                      <div className="flex flex-col gap-2">
                        {promptGroups.draft.map((prompt) => (
                          <button
                            key={prompt}
                            type="button"
                            onClick={() => void askAssistant(prompt)}
                            className="rounded-xl border border-primary/25 bg-primary/5 px-3.5 py-2.5 text-left text-xs font-medium text-foreground transition-colors hover:border-primary/50 cursor-pointer"
                          >
                            {prompt}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                turns.map((turn) => {
                  const editorLink = turn.response?.output.draft
                    ? buildDraftEditorLink(turn.response.output.draft)
                    : null;

                  return (
                    <div key={turn.id} className="space-y-3">
                      <div className="flex justify-end">
                        <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-primary px-4 py-2.5 text-sm text-primary-foreground">
                          {turn.question}
                        </div>
                      </div>

                      {turn.error ? (
                        <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive">
                          {turn.error}
                        </div>
                      ) : turn.response ? (
                        <div className="space-y-3 rounded-2xl border border-border bg-background p-4 text-sm">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <Badge
                              variant={turn.response.mode === "live" ? "success" : "warning"}
                              className="text-[11px]"
                            >
                              {turn.response.mode === "live" ? (
                                <span className="inline-flex items-center gap-1">
                                  <Zap className="h-3 w-3" />
                                  {turn.response.provider ?? "AI"} · {turn.response.model ?? "model"}
                                </span>
                              ) : (
                                "Fallback: Verified Data"
                              )}
                            </Badge>
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => void askAssistant(turn.question)}
                                disabled={busy}
                                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground disabled:opacity-40"
                                title="Regenerate response"
                              >
                                <RefreshCw className="h-3 w-3" />
                                Retry
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy(turn.id, turn.response!.output.answer, "Reply copied")
                                }
                                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                              >
                                {copiedId === turn.id ? (
                                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                                Copy
                              </button>
                            </div>
                          </div>

                          <p className="whitespace-pre-wrap leading-relaxed text-foreground">
                            {turn.response.output.answer}
                          </p>

                          {turn.response.output.highlights.length > 0 && (
                            <ul className="space-y-1.5 border-t border-border pt-3 text-xs">
                              {turn.response.output.highlights.map((h, i) => (
                                <li
                                  key={i}
                                  className="flex items-start justify-between gap-2 rounded-lg bg-secondary/50 px-3 py-2"
                                >
                                  <span className="text-foreground leading-relaxed">{h.text}</span>
                                  <span className="shrink-0 font-mono text-[10px] text-primary">
                                    {h.evidenceIds.join(",")}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          )}

                          {turn.response.output.draft && (
                            <div className="rounded-xl border border-primary/25 bg-primary/5 p-3 text-xs space-y-2.5">
                              <div className="flex items-center justify-between">
                                <span className="inline-flex items-center gap-1.5 font-semibold text-primary">
                                  <FileText className="h-3.5 w-3.5" />
                                  Draft ({turn.response.output.draft.kind})
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCopy(
                                      `${turn.id}-draft`,
                                      `${turn.response!.output.draft!.title}\n\n${turn.response!.output.draft!.body}`,
                                      "Draft copied"
                                    )
                                  }
                                  className="font-medium text-primary hover:underline"
                                >
                                  Copy Draft
                                </button>
                              </div>
                              <p className="font-semibold text-foreground">
                                {turn.response.output.draft.title}
                              </p>
                              <p className="whitespace-pre-wrap text-muted-foreground leading-relaxed">
                                {turn.response.output.draft.body}
                              </p>
                              {editorLink && (
                                <Link
                                  href={editorLink.href}
                                  onClick={() => setOpen(false)}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                                >
                                  {editorLink.label}
                                  <ArrowRight className="h-3 w-3" />
                                </Link>
                              )}
                            </div>
                          )}

                          {turn.response.evidence.length > 0 && (
                            <div>
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedEvidence((prev) => ({
                                    ...prev,
                                    [turn.id]: !prev[turn.id],
                                  }))
                                }
                                className="text-[11px] font-medium text-muted-foreground hover:text-foreground"
                              >
                                {expandedEvidence[turn.id]
                                  ? "Hide verified evidence"
                                  : `View ${turn.response.evidence.length} verified records`}
                              </button>
                              {expandedEvidence[turn.id] && (
                                <div className="mt-2 space-y-1 rounded-lg bg-secondary/40 p-2.5 text-[11px] text-muted-foreground">
                                  {turn.response.evidence.map((ev) => (
                                    <p key={ev.id}>
                                      <strong className="text-foreground">{ev.id}:</strong> {ev.text}
                                    </p>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                          {turn.response.output.suggestedRoutes.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {turn.response.output.suggestedRoutes.map((route) => (
                                <Link
                                  key={route.href}
                                  href={route.href}
                                  onClick={() => setOpen(false)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-border bg-secondary px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/40"
                                >
                                  {route.label}
                                  <ArrowRight className="h-3 w-3" />
                                </Link>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-3 text-xs text-muted-foreground">
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                          Checking authorized school records...
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void askAssistant(input);
              }}
              className="border-t border-border bg-card p-4"
            >
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleVoiceInput}
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                    listening
                      ? "border-destructive bg-destructive/10 text-destructive"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  }`}
                  title={listening ? "Stop voice input" : "Speak question"}
                  aria-label={listening ? "Stop voice input" : "Speak question"}
                >
                  {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask in English, বাংলা, or Banglish..."
                  aria-label="Ask School Diary Assistant"
                  disabled={busy}
                />
                <Button type="submit" size="icon" disabled={busy || input.trim().length < 2} aria-label="Send message">
                  {busy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </form>
          </aside>
        </div>
      )}
    </>
  );
}
