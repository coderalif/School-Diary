"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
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

export function SchoolAssistantDrawer({
  role,
  open: controlledOpen,
  onOpenChange,
}: {
  role: UserRole;
  open?: boolean;
  onOpenChange?: (next: boolean) => void;
}) {
  const { toast } = useToast();
  const [internalOpen, setInternalOpen] = React.useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = React.useCallback(
    (next: boolean) => {
      if (onOpenChange) onOpenChange(next);
      else setInternalOpen(next);
    },
    [onOpenChange]
  );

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
      {/* Unmistakable AI Floating Trigger */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="print:hidden group fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 ring-1 ring-white/20 transition-all duration-200 hover:scale-[1.03] hover:shadow-xl hover:shadow-violet-600/30 active:scale-95 cursor-pointer"
        aria-label="Open School Diary AI Assistant"
      >
        <span className="relative flex h-5 w-5 items-center justify-center rounded-full bg-white/15">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <span>Ask School AI</span>
        <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
          AI
        </span>
      </button>

      {/* Slide-Over AI Assistant Drawer */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end print:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="School Diary AI Assistant"
        >
          <div
            className="animate-fade-in fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setOpen(false)}
          />

          <aside className="animate-slide-right relative z-10 flex h-full w-full max-w-md flex-col border-l border-border bg-card shadow-2xl">
            {/* Subtle AI Gradient Top Accent */}
            <div className="h-1 w-full bg-gradient-to-r from-blue-500 via-violet-500 to-cyan-500" />

            {/* AI Identity Header */}
            <div className="flex items-center justify-between border-b border-border bg-gradient-to-r from-blue-500/[0.06] via-violet-500/[0.05] to-transparent px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-sm">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card bg-emerald-500" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold text-foreground">
                      School Diary AI
                    </h2>
                    <span className="rounded-full bg-violet-500/12 px-2 py-0.5 text-[10px] font-semibold text-violet-600 dark:text-violet-300">
                      AI Assistant
                    </span>
                  </div>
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

            {/* Conversation Feed */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-5">
              {turns.length === 0 ? (
                <div className="space-y-5 animate-fade-in">
                  <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-blue-500/[0.07] via-violet-500/[0.05] to-transparent p-4 text-sm">
                    <div className="flex items-center gap-2 font-semibold text-foreground">
                      <Bot className="h-4 w-4 text-primary" />
                      <span>Intelligent {roleMeta.label} Copilot</span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                      Ask questions naturally in English, বাংলা, or Banglish. Answers cite verified school records, and drafts open directly in your editor for final approval.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Ask AI About Records
                    </p>
                    <div className="flex flex-col gap-2">
                      {promptGroups.ask.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => void askAssistant(prompt)}
                          className="group flex items-center justify-between gap-2 rounded-xl border border-border bg-background px-3.5 py-2.5 text-left text-xs font-medium text-foreground transition-all hover:border-primary/40 hover:bg-secondary/60 cursor-pointer"
                        >
                          <span>{prompt}</span>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                        </button>
                      ))}
                    </div>
                  </div>

                  {promptGroups.draft && promptGroups.draft.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                        AI Draft &amp; Prepare
                      </p>
                      <div className="flex flex-col gap-2">
                        {promptGroups.draft.map((prompt) => (
                          <button
                            key={prompt}
                            type="button"
                            onClick={() => void askAssistant(prompt)}
                            className="group flex items-center justify-between gap-2 rounded-xl border border-violet-500/25 bg-violet-500/[0.06] px-3.5 py-2.5 text-left text-xs font-medium text-foreground transition-all hover:border-violet-500/50 hover:bg-violet-500/10 cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-2">
                              <Sparkles className="h-3.5 w-3.5 text-violet-500" />
                              {prompt}
                            </span>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-violet-500/60 transition-transform group-hover:translate-x-0.5" />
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
                    <div key={turn.id} className="space-y-3 animate-fade-up">
                      {/* User Prompt Bubble */}
                      <div className="flex justify-end">
                        <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-sm text-white shadow-xs">
                          {turn.question}
                        </div>
                      </div>

                      {/* AI Reply Card */}
                      {turn.error ? (
                        <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive">
                          {turn.error}
                        </div>
                      ) : turn.response ? (
                        <div className="flex items-start gap-2.5">
                          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-xs">
                            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                          </div>
                          <div className="min-w-0 flex-1 space-y-3 rounded-2xl rounded-tl-sm border border-border bg-background p-4 text-sm shadow-2xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <Badge
                                variant={turn.response.mode === "live" ? "success" : "warning"}
                                className="text-[11px]"
                              >
                                {turn.response.mode === "live" ? (
                                  <span className="inline-flex items-center gap-1">
                                    <Zap className="h-3 w-3" />
                                    Live AI · {turn.response.model ?? turn.response.provider}
                                  </span>
                                ) : (
                                  "Verified Data Fallback"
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
                                    <span className="leading-relaxed text-foreground">{h.text}</span>
                                    <span className="shrink-0 rounded bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
                                      {h.evidenceIds.join(",")}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            )}

                            {turn.response.output.draft && (
                              <div className="space-y-2.5 rounded-xl border border-violet-500/25 bg-gradient-to-br from-blue-500/[0.06] to-violet-500/[0.06] p-3.5 text-xs">
                                <div className="flex items-center justify-between">
                                  <span className="inline-flex items-center gap-1.5 font-semibold text-violet-600 dark:text-violet-300">
                                    <FileText className="h-3.5 w-3.5" />
                                    AI Draft ({turn.response.output.draft.kind})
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
                                <p className="whitespace-pre-wrap leading-relaxed text-muted-foreground">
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
                                    ? "Hide source facts"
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
                        </div>
                      ) : (
                        /* Smooth 3-dot AI Thinking Wave */
                        <div className="flex items-start gap-2.5">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-white">
                            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                          </div>
                          <div className="inline-flex items-center gap-2.5 rounded-2xl rounded-tl-sm border border-border bg-background px-4 py-3 text-xs text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                              <span className="ai-dot-1 h-1.5 w-1.5 rounded-full bg-violet-500" />
                              <span className="ai-dot-2 h-1.5 w-1.5 rounded-full bg-blue-500" />
                              <span className="ai-dot-3 h-1.5 w-1.5 rounded-full bg-cyan-500" />
                            </span>
                            <span>AI is analyzing school records...</span>
                          </div>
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
                  placeholder="Ask AI in English, বাংলা, or Banglish..."
                  aria-label="Ask School Diary AI Assistant"
                  disabled={busy}
                />
                <Button
                  type="submit"
                  size="icon"
                  disabled={busy || input.trim().length < 2}
                  aria-label="Send message"
                  className="bg-gradient-to-r from-blue-600 to-violet-600 text-white hover:opacity-90"
                >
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
