"use client";

import * as React from "react";
import { Sparkles } from "lucide-react";
import { toDhakaDateKey } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { ErrorState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { AgentResultCard, type AgentResultPayload } from "@/features/ai/agent-result-card";

interface RefOption { _id: string; name: string; classId?: string; }

export function TeacherBriefPanel() {
  const { toast } = useToast();
  const [classes,   setClasses]   = React.useState<RefOption[]>([]);
  const [sections,  setSections]  = React.useState<RefOption[]>([]);
  const [classId,   setClassId]   = React.useState("");
  const [sectionId, setSectionId] = React.useState("");
  const [dateKey,   setDateKey]   = React.useState(() => toDhakaDateKey());
  const [busy,      setBusy]      = React.useState(false);
  const [error,     setError]     = React.useState<string | null>(null);
  const [result,    setResult]    = React.useState<AgentResultPayload | null>(null);

  React.useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/v1/academics/classes").then((r) => r.json()),
      fetch("/api/v1/academics/sections").then((r) => r.json()),
    ]).then(([cJson, sJson]) => {
      if (!active) return;
      setClasses(cJson.data ?? []);
      setSections(sJson.data ?? []);
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  const handleGenerate = async () => {
    if (!classId || !sectionId) { toast({ type: "error", title: "Select a class and section first" }); return; }
    setBusy(true); setError(null);
    try {
      const res  = await fetch("/api/v1/agents/classroom-brief", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ classId, sectionId, dateKey }) });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(res.status === 429 ? "Daily AI demo quota reached." : json.error?.message ?? "Could not generate brief.");
      setResult(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to generate brief.");
    } finally { setBusy(false); }
  };

  return (
    <div className="space-y-4">
      <Card className="overflow-hidden border-violet-500/25">
        <div className="h-0.5 w-full bg-gradient-to-r from-blue-500 via-violet-500 to-cyan-500" />
        <CardHeader className="pb-4 bg-gradient-to-r from-blue-500/[0.04] via-violet-500/[0.04] to-transparent">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-xs">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-base">Classroom Brief AI Agent</CardTitle>
                <Badge variant="outline" className="border-violet-500/30 bg-violet-500/10 text-[11px] text-violet-600 dark:text-violet-300">
                  AI Copilot
                </Badge>
              </div>
              <CardDescription className="mt-0.5 text-xs">
                Generates a structured daily summary from live attendance counts, diary topics, and missing subject entries.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-4">
          <Select value={classId} onChange={(e) => { setClassId(e.target.value); setSectionId(""); }} aria-label="Select class">
            <option value="">Select Class</option>
            {classes.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </Select>
          <Select value={sectionId} onChange={(e) => setSectionId(e.target.value)} aria-label="Select section">
            <option value="">Select Section</option>
            {sections.filter((s) => !classId || s.classId === classId).map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </Select>
          <Input type="date" value={dateKey} onChange={(e) => setDateKey(e.target.value)} aria-label="Select date" />
          <Button type="button" onClick={handleGenerate} isLoading={busy}>
            <Sparkles className="h-4 w-4" />
            Generate Brief
          </Button>
        </CardContent>
      </Card>

      {error  && <ErrorState message={error} onRetry={handleGenerate} />}
      {result && (
        <AgentResultCard
          title="Classroom Daily Brief"
          result={result}
          onUseDraft={(text) => {
            void navigator.clipboard?.writeText(text);
            toast({ type: "success", title: "Draft summary copied" });
          }}
        />
      )}
    </div>
  );
}
