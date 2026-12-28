"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  Bot,
  Check,
  Copy,
  FileText,
  HelpCircle,
  Loader2,
  Maximize2,
  MessageSquare,
  Mic,
  MicOff,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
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

const SUGGESTED_PROMPTS: Record<
  UserRole,
  { ask: string[]; troubleshoot: string[]; chat: string[]; draft?: string[] }
> = {
  school_admin: {
    ask: [
      "Show me today's attendance summary",
      "Which student records are incomplete?",
    ],
    troubleshoot: [
      "Published exam marks কীভাবে edit করবো?",
      "Parent portal-এ child দেখাচ্ছে না কেন?",
    ],
    chat: ["Hello! Tumi School Admin ke ki ki help korte paro?"],
    draft: ["Draft a notice about upcoming examinations"],
  },
  teacher: {
    ask: [
      "Summarize today's attendance and diary status",
      "Summarize my students' exam performance",
    ],
    troubleshoot: [
      "Routine slot add করতে গেলে conflict দেখাচ্ছে কেন?",
      "Published exam-এ marks edit করতে পারছি না",
    ],
    chat: ["Hi! Give me 3 tips for better class engagement"],
    draft: [
      "Generate 10 MCQs about algebra",
      "Draft homework and a parent reminder for tomorrow",
    ],
  },
  student: {
    ask: [
      "Amar ajker homework ki ki?",
      "Show my attendance and upcoming exam results",
    ],
    troubleshoot: [
      "আমার ক্লাস রুটিন বা রেজাল্ট কীভাবে দেখবো?",
    ],
    chat: [
      "Hi! Tumi ke ebong amake ki help korte paro?",
      "Give me a smart study strategy before exams",
    ],
  },
  parent: {
    ask: [
      "Amar sontaner homework o attendance ki obostha?",
      "Show my child's fee due and recent results",
    ],
    troubleshoot: [
      "Bank-slip payment approve ও receipt প্রিন্ট করবো কীভাবে?",
    ],
    chat: ["Hello! How can I track my child's progress better?"],
  },
  accountant: {
    ask: [
      "Show BDT fee collection summary",
      "Pending fee approvals দেখাও",
    ],
    troubleshoot: [
      "Payment approve ও Official Receipt প্রিন্ট কীভাবে করবো?",
    ],
    chat: ["Hi! Summarize key accounting tasks for today"],
  },
  super_admin: {
    ask: ["Show multi-school platform overview"],
    troubleshoot: ["How do schools manage isolated academic sessions?"],
    chat: ["Hello! Summarize platform capabilities"],
  },
  principal: {
    ask: ["Show school operations summary"],
    troubleshoot: ["How do teachers unlock published exam marks?"],
    chat: ["Hello!"],
  },
  receptionist: {
    ask: ["Show recent school notices"],
    troubleshoot: ["How do parents link to student accounts?"],
    chat: ["Hello!"],
  },
  librarian: {
    ask: ["Show school summary"],
    troubleshoot: ["Where can students check notices?"],
    chat: ["Hello!"],
  },
  activity_coordinator: {
    ask: ["Show school announcements"],
    troubleshoot: ["How are school events announced?"],
    chat: ["Hello!"],
  },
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

interface SpeechRecognitionResultEvent {
  resultIndex?: number;
  results: ArrayLike<{
    isFinal?: boolean;
    0: { transcript: string };
  }>;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function SchoolAssistantWorkspace({
  role,
  mode = "drawer",
  onClose,
}: {
  role: UserRole;
  mode?: "drawer" | "page";
  onClose?: () => void;
}) {
  const pathname = usePathname();
  const { toast } = useToast();
  const [input, setInput] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [listening, setListening] = React.useState(false);
  const [voiceLang, setVoiceLang] = React.useState<"bn-BD" | "en-US">("bn-BD");
  const [autoSpeak, setAutoSpeak] = React.useState(false);
  const [speakingId, setSpeakingId] = React.useState<string | null>(null);
  const [turns, setTurns] = React.useState<ChatTurn[]>([]);
  const [children, setChildren] = React.useState<ChildOption[]>([]);
  const [selectedChildId, setSelectedChildId] = React.useState("");
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [expandedEvidence, setExpandedEvidence] = React.useState<Record<string, boolean>>({});
  const [confirmDraftId, setConfirmDraftId] = React.useState<string | null>(null);
  const [draftAudience, setDraftAudience] = React.useState<"ALL" | "PARENT" | "TEACHER" | "STUDENT">("ALL");
  const [publishingDraftId, setPublishingDraftId] = React.useState<string | null>(null);
  const [publishedDraftIds, setPublishedDraftIds] = React.useState<Record<string, boolean>>({});
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const nextIdRef = React.useRef(1);
  const recognitionRef = React.useRef<SpeechRecognitionInstance | null>(null);
  const storageKey = `schoora_ai_turns_${role}`;

  const roleMeta = ROLE_METADATA[role];
  const promptGroups = SUGGESTED_PROMPTS[role] ?? { ask: [], troubleshoot: [], chat: [] };

  React.useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const saved = window.sessionStorage.getItem(storageKey);
        if (saved) {
          const parsed = JSON.parse(saved) as ChatTurn[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setTurns(parsed.slice(-12));
            nextIdRef.current = parsed.length + 1;
          }
        }
      } catch {
        // Ignore malformed session history
      }
    });
    return () => {
      active = false;
    };
  }, [storageKey]);

  React.useEffect(() => {
    try {
      if (turns.length === 0) {
        window.sessionStorage.removeItem(storageKey);
      } else {
        window.sessionStorage.setItem(storageKey, JSON.stringify(turns.slice(-12)));
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [turns, storageKey]);

  React.useEffect(() => {
    if (role !== "parent" || children.length > 0) return;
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
  }, [role, children.length]);

  React.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [turns, busy]);

  React.useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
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
        currentPath?: string;
        history?: Array<{ role: "user" | "assistant"; text: string }>;
      } = { question, currentPath: pathname };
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
      const result = json.data as SchoolAssistantResult;
      setTurns((prev) =>
        prev.map((t) =>
          t.id === turnId ? { ...t, response: result } : t
        )
      );
      if (autoSpeak) {
        toggleReadAloud(turnId, result.output.answer);
      }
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
        description: "Please use Google Chrome or Microsoft Edge for voice input.",
      });
      return;
    }

    const rec = new SpeechRec();
    rec.lang = voiceLang;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    const baseText = input.trim();
    rec.onresult = (event) => {
      let full = "";
      for (let i = 0; i < event.results.length; i++) {
        full += event.results[i]?.[0]?.transcript ?? "";
      }
      const spoken = full.trim();
      if (spoken) {
        setInput(baseText ? `${baseText} ${spoken}` : spoken);
      }
    };
    rec.onerror = (ev) => {
      setListening(false);
      const code = ev?.error ?? "";
      if (code === "not-allowed" || code === "service-not-allowed") {
        toast({
          type: "error",
          title: "Microphone permission blocked",
          description: "Click the lock/mic icon in your browser address bar to allow microphone access.",
        });
      } else if (code === "audio-capture") {
        toast({
          type: "error",
          title: "No microphone found",
          description: "Check your microphone connection and try again.",
        });
      } else if (code === "no-speech") {
        toast({
          type: "error",
          title: "No speech detected",
          description: "Please speak clearly into your microphone.",
        });
      }
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    try {
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      toast({
        type: "error",
        title: "Could not start voice input",
        description: "Please check microphone permissions in your browser.",
      });
    }
  };

  const toggleReadAloud = (id: string, text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      toast({ type: "error", title: "Audio playback unavailable in this browser" });
      return;
    }
    if (speakingId === id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const isBangla = /[\u0980-\u09FF]/.test(text);
    const targetLang = isBangla ? "bn-BD" : "en-US";
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = targetLang;
    const voices = window.speechSynthesis.getVoices();
    const matchedVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith(isBangla ? "bn" : "en")) ?? null;
    if (matchedVoice) utterance.voice = matchedVoice;
    utterance.onend = () => setSpeakingId((curr) => (curr === id ? null : curr));
    utterance.onerror = () => setSpeakingId((curr) => (curr === id ? null : curr));
    setSpeakingId(id);
    window.speechSynthesis.speak(utterance);
  };

  const handleCopy = (id: string, text: string, label: string) => {
    void navigator.clipboard?.writeText(text);
    setCopiedId(id);
    toast({ type: "success", title: label });
    setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
  };

  const publishNoticeDraft = async (
    turnId: string,
    draft: NonNullable<SchoolAssistantResult["output"]["draft"]>
  ) => {
    setPublishingDraftId(turnId);
    try {
      const res = await fetch("/api/v1/notices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: draft.title.replace(/\s*\(Review Required\)\s*$/i, "").slice(0, 160),
          content: draft.body.slice(0, 4000),
          audience: draftAudience,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast({
          type: "error",
          title: "Publish failed",
          description: json.error?.message ?? "Could not publish notice.",
        });
        return;
      }
      setPublishedDraftIds((prev) => ({ ...prev, [turnId]: true }));
      setConfirmDraftId(null);
      toast({
        type: "success",
        title: "Notice published",
        description: `Published to ${draftAudience} in School Notices.`,
      });
    } catch {
      toast({ type: "error", title: "Network error while publishing notice" });
    } finally {
      setPublishingDraftId(null);
    }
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
    <div
      className={
        mode === "page"
          ? "flex h-[calc(100vh-11rem)] min-h-[540px] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
          : "flex h-full flex-col"
      }
    >
      {/* Subtle AI Gradient Top Accent */}
      <div className="h-1 w-full shrink-0 bg-gradient-to-r from-blue-500 via-violet-500 to-cyan-500" />

      {/* AI Identity Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-border bg-gradient-to-r from-blue-500/[0.06] via-violet-500/[0.05] to-transparent px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-sm">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card bg-emerald-500" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-foreground">
                Schoora AI
              </h2>
              <span className="rounded-full bg-violet-500/12 px-2 py-0.5 text-[10px] font-semibold text-violet-600 dark:text-violet-300">
                Powered by School Diary
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              {roleMeta.label} · Universal Assistant, Solver &amp; School Copilot
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {mode === "drawer" && (
            <Link
              href="/assistant"
              onClick={onClose}
              className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              title="Open Full AI Workspace"
              aria-label="Open Full AI Workspace"
            >
              <Maximize2 className="h-4 w-4" />
            </Link>
          )}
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
          {mode === "drawer" && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              aria-label="Close assistant"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Parent Child Selector */}
      {role === "parent" && children.length > 1 && (
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-secondary/35 px-5 py-2.5 text-xs">
          <span className="font-medium text-muted-foreground">Child Context:</span>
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
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold text-foreground">
                  <Bot className="h-4 w-4 text-primary" />
                  <span>Ask anything. Understand everything. Get things done.</span>
                </div>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Your unified School &amp; Knowledge Assistant — check live school records, get proactive daily alerts, solve workflow or STEM problems step by step, or chat naturally in EN / বাংলা / Banglish.
              </p>
              <button
                type="button"
                onClick={() =>
                  void askAssistant(
                    "Give me my Daily Briefing, pending tasks, and any important alerts for today."
                  )
                }
                disabled={busy}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-opacity hover:opacity-90 cursor-pointer disabled:opacity-50"
              >
                <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                Get Today&apos;s Daily Briefing &amp; Alerts
              </button>
            </div>

            <div className={mode === "page" ? "grid gap-4 md:grid-cols-2" : "space-y-4"}>
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Records &amp; Insights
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

              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  Troubleshoot &amp; Step-by-Step Help
                </p>
                <div className="flex flex-col gap-2">
                  {promptGroups.troubleshoot.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void askAssistant(prompt)}
                      className="group flex items-center justify-between gap-2 rounded-xl border border-amber-500/25 bg-amber-500/[0.05] px-3.5 py-2.5 text-left text-xs font-medium text-foreground transition-all hover:border-amber-500/50 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <HelpCircle className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                        <span>{prompt}</span>
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-amber-500/60 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Natural Chat &amp; Tips
                </p>
                <div className="flex flex-col gap-2">
                  {promptGroups.chat.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void askAssistant(prompt)}
                      className="group flex items-center justify-between gap-2 rounded-xl border border-border bg-background px-3.5 py-2.5 text-left text-xs font-medium text-foreground transition-all hover:border-primary/40 hover:bg-secondary/60 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <MessageSquare className="h-3.5 w-3.5 shrink-0 text-primary" />
                        <span>{prompt}</span>
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5" />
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
                          <Sparkles className="h-3.5 w-3.5 shrink-0 text-violet-500" />
                          <span>{prompt}</span>
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-violet-500/60 transition-transform group-hover:translate-x-0.5" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          turns.map((turn) => {
            const editorLink = turn.response?.output.draft
              ? buildDraftEditorLink(turn.response.output.draft)
              : null;

            return (
              <div key={turn.id} className="space-y-3 animate-fade-up">
                <div className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-sm text-white shadow-xs">
                    {turn.question}
                  </div>
                </div>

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
                            "Verified Assistant"
                          )}
                        </Badge>
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              toggleReadAloud(turn.id, turn.response!.output.answer)
                            }
                            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                            title={speakingId === turn.id ? "Stop voice" : "Listen"}
                          >
                            {speakingId === turn.id ? (
                              <VolumeX className="h-3.5 w-3.5 text-primary" />
                            ) : (
                              <Volume2 className="h-3.5 w-3.5" />
                            )}
                          </button>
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
                          <div className="flex flex-wrap items-center gap-2">
                            {editorLink && (
                              <Link
                                href={editorLink.href}
                                onClick={onClose}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                              >
                                {editorLink.label}
                                <ArrowRight className="h-3 w-3" />
                              </Link>
                            )}
                            {turn.response.output.draft.kind === "notice" &&
                              (role === "school_admin" || role === "teacher") &&
                              (publishedDraftIds[turn.id] ? (
                                <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                                  <Check className="h-3.5 w-3.5" />
                                  Published to Notices
                                </span>
                              ) : confirmDraftId === turn.id ? (
                                <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 p-1.5">
                                  <select
                                    aria-label="Notice audience"
                                    value={draftAudience}
                                    onChange={(e) =>
                                      setDraftAudience(
                                        e.target.value as "ALL" | "PARENT" | "TEACHER" | "STUDENT"
                                      )
                                    }
                                    className="h-7 rounded border border-border bg-background px-2 text-[11px] text-foreground"
                                  >
                                    <option value="ALL">Audience: All</option>
                                    <option value="PARENT">Parents</option>
                                    <option value="STUDENT">Students</option>
                                    <option value="TEACHER">Teachers</option>
                                  </select>
                                  <button
                                    type="button"
                                    disabled={publishingDraftId === turn.id}
                                    onClick={() =>
                                      void publishNoticeDraft(turn.id, turn.response!.output.draft!)
                                    }
                                    className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                  >
                                    {publishingDraftId === turn.id ? "Publishing..." : "Confirm Publish"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDraftId(null)}
                                    className="rounded px-2 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDraftId(turn.id)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-500/20 dark:text-emerald-300"
                                >
                                  Publish Notice...
                                </button>
                              ))}
                          </div>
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

                      {/* Quick Action Routes */}
                      {turn.response.output.suggestedRoutes.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {turn.response.output.suggestedRoutes.map((route) => (
                            <Link
                              key={route.href}
                              href={route.href}
                              onClick={onClose}
                              className="inline-flex items-center gap-1 rounded-lg border border-border bg-secondary px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/40"
                            >
                              {route.label}
                              <ArrowRight className="h-3 w-3" />
                            </Link>
                          ))}
                        </div>
                      )}

                      {/* Next Follow-up Chips */}
                      {turn.response.output.followUps.length > 0 && (
                        <div className="border-t border-border pt-2.5 space-y-1.5">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Next Questions
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {turn.response.output.followUps.map((fq) => (
                              <button
                                key={fq}
                                type="button"
                                disabled={busy}
                                onClick={() => void askAssistant(fq)}
                                className="rounded-full border border-violet-500/25 bg-violet-500/[0.06] px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:border-violet-500/50 cursor-pointer disabled:opacity-50"
                              >
                                {fq}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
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
                      <span>Thinking...</span>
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
        className="shrink-0 space-y-2 border-t border-border bg-card p-3.5 sm:p-4"
      >
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-1.5">
            <span className="text-muted-foreground">Voice:</span>
            <button
              type="button"
              onClick={() => setVoiceLang("bn-BD")}
              className={`rounded-md border px-2 py-0.5 font-semibold transition-colors cursor-pointer ${
                voiceLang === "bn-BD"
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-background text-muted-foreground hover:text-foreground"
              }`}
            >
              বাংলা
            </button>
            <button
              type="button"
              onClick={() => setVoiceLang("en-US")}
              className={`rounded-md border px-2 py-0.5 font-semibold transition-colors cursor-pointer ${
                voiceLang === "en-US"
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-background text-muted-foreground hover:text-foreground"
              }`}
            >
              English
            </button>
          </div>
          <button
            type="button"
            onClick={() => setAutoSpeak((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-medium transition-colors cursor-pointer ${
              autoSpeak
                ? "border-primary bg-primary/10 text-primary"
                : "border-border bg-background text-muted-foreground hover:text-foreground"
            }`}
            title="Automatically read AI replies aloud"
          >
            {autoSpeak ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
            Auto-Speak
          </button>
        </div>
        {listening && (
          <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-1.5 text-xs font-medium text-destructive">
            <span className="h-2 w-2 animate-pulse rounded-full bg-destructive" />
            <span>
              Listening ({voiceLang === "bn-BD" ? "বাংলা" : "English"})... Speak now, then click Mic to stop.
            </span>
          </div>
        )}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleVoiceInput}
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
              listening
                ? "border-destructive bg-destructive/10 text-destructive"
                : "border-border bg-background text-muted-foreground hover:text-foreground"
            }`}
            title={listening ? "Stop voice input" : `Speak in ${voiceLang === "bn-BD" ? "বাংলা" : "English"}`}
            aria-label={listening ? "Stop voice input" : "Speak question"}
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Chat, troubleshoot an issue, or speak in EN / বাংলা..."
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
    </div>
  );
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
  const [internalOpen, setInternalOpen] = React.useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = React.useCallback(
    (next: boolean) => {
      if (onOpenChange) onOpenChange(next);
      else setInternalOpen(next);
    },
    [onOpenChange]
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="print:hidden group fixed bottom-20 right-4 z-40 inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 ring-1 ring-white/20 transition-all duration-200 hover:scale-[1.03] hover:shadow-xl hover:shadow-violet-600/30 active:scale-95 cursor-pointer lg:bottom-5 lg:right-5"
        aria-label="Open School Diary AI Assistant"
      >
        <span className="relative flex h-5 w-5 items-center justify-center rounded-full bg-white/15">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <span>Ask Schoora AI</span>
        <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
          AI
        </span>
      </button>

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

          <aside className="animate-slide-right relative z-10 h-full w-full max-w-md border-l border-border bg-card shadow-2xl">
            <SchoolAssistantWorkspace
              role={role}
              mode="drawer"
              onClose={() => setOpen(false)}
            />
          </aside>
        </div>
      )}
    </>
  );
}
