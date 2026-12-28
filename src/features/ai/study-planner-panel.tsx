"use client";

import * as React from "react";
import { Calendar, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { ErrorState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { AgentResultCard, type AgentResultPayload } from "@/features/ai/agent-result-card";

interface LinkedStudentOption {
  id: string;
  studentId: string;
  name: string;
}

export function StudyPlannerPanel({
  linkedStudents = [],
}: {
  linkedStudents?: LinkedStudentOption[];
}) {
  const { toast } = useToast();
  const [selectedStudentId, setSelectedStudentId] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<AgentResultPayload | null>(null);

  const effectiveStudentId = selectedStudentId || linkedStudents[0]?.id || "";

  const handlePlan = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/agents/study-planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          effectiveStudentId ? { studentId: effectiveStudentId } : {}
        ),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(
          res.status === 429
            ? "Daily AI demo quota reached."
            : json.error?.message ?? "Could not generate study plan."
        );
      }
      setResult(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to generate study plan.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="overflow-hidden border-violet-500/25">
        <div className="h-0.5 w-full bg-gradient-to-r from-blue-500 via-violet-500 to-cyan-500" />
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between bg-gradient-to-r from-blue-500/[0.04] via-violet-500/[0.04] to-transparent">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-xs">
              <Calendar className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-base">Study Planner &amp; Progress AI Agent</CardTitle>
                <Badge variant="outline" className="border-violet-500/30 bg-violet-500/10 text-[11px] text-violet-600 dark:text-violet-300">
                  AI Copilot
                </Badge>
              </div>
              <CardDescription className="mt-0.5 text-xs">
                Prioritizes upcoming homework deadlines and summarizes attendance and published exam progress from verified school records.
              </CardDescription>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {linkedStudents.length > 1 && (
              <Select
                aria-label="Select student for study plan"
                value={effectiveStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-48"
              >
                {linkedStudents.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name} ({st.studentId})
                  </option>
                ))}
              </Select>
            )}
            <Button type="button" onClick={handlePlan} isLoading={busy} size="sm">
              <Sparkles className="h-4 w-4" />
              Plan My Week
            </Button>
          </div>
        </CardHeader>
        {!result && !error && (
          <CardContent className="pt-0">
            <p className="rounded-xl bg-secondary/50 px-4 py-3 text-xs text-muted-foreground">
              Click <strong className="text-foreground">Plan My Week</strong> to generate a deadline-sorted study checklist from verified school records.
            </p>
          </CardContent>
        )}
      </Card>

      {error && <ErrorState message={error} onRetry={handlePlan} />}
      {result && (
        <AgentResultCard
          title="Weekly Study Plan & Progress Brief"
          result={result}
          onUseDraft={(text) => {
            void navigator.clipboard?.writeText(text);
            toast({ type: "success", title: "Study summary copied" });
          }}
        />
      )}
    </div>
  );
}
