"use client";

import * as React from "react";
import { Calendar, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/states";
import { AgentResultCard, type AgentResultPayload } from "@/features/ai/agent-result-card";

export function StudyPlannerPanel() {
  const [busy,   setBusy]   = React.useState(false);
  const [error,  setError]  = React.useState<string | null>(null);
  const [result, setResult] = React.useState<AgentResultPayload | null>(null);

  const handlePlan = async () => {
    setBusy(true);
    setError(null);
    try {
      const res  = await fetch("/api/v1/agents/study-planner", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(res.status === 429 ? "Daily AI demo quota reached." : json.error?.message ?? "Could not generate study plan.");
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
      <Card className="border-primary/20">
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Calendar className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <CardTitle className="text-base">AI Study Planner &amp; Progress Brief</CardTitle>
              <CardDescription className="mt-0.5 text-xs">
                Prioritizes upcoming homework deadlines and summarizes your attendance and exam progress.
              </CardDescription>
            </div>
          </div>
          <Button type="button" onClick={handlePlan} isLoading={busy} size="sm" className="shrink-0">
            <Sparkles className="h-4 w-4" />
            Plan My Week
          </Button>
        </CardHeader>
        {!result && !error && (
          <CardContent className="pt-0">
            <p className="rounded-xl bg-secondary/50 px-4 py-3 text-xs text-muted-foreground">
              Click <strong className="text-foreground">Plan My Week</strong> to generate a deadline-sorted checklist from your verified school records.
            </p>
          </CardContent>
        )}
      </Card>

      {error  && <ErrorState message={error} onRetry={handlePlan} />}
      {result && <AgentResultCard title="Weekly Study Plan" result={result} />}
    </div>
  );
}
