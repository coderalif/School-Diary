"use client";

import * as React from "react";
import { Calendar, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/states";
import {
  AgentResultCard,
  type AgentResultPayload,
} from "@/features/ai/agent-result-card";

export function StudyPlannerPanel() {
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<AgentResultPayload | null>(null);

  const handlePlan = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/agents/study-planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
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
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Calendar className="h-4 w-4 text-primary" aria-hidden="true" />
              AI Study Planner &amp; Progress Brief
            </CardTitle>
            <CardDescription>
              Prioritizes upcoming homework deadlines and summarizes attendance and published exam progress.
            </CardDescription>
          </div>
          <Button type="button" onClick={handlePlan} isLoading={busy} size="sm">
            <Sparkles className="h-4 w-4" />
            Plan My Week
          </Button>
        </CardHeader>
        {!result && !error && (
          <CardContent className="pt-0 text-xs text-muted-foreground">
            Click &ldquo;Plan My Week&rdquo; to generate a deadline-sorted checklist from verified school records.
          </CardContent>
        )}
      </Card>

      {error && <ErrorState message={error} onRetry={handlePlan} />}

      {result && <AgentResultCard title="Weekly Study Plan" result={result} />}
    </div>
  );
}
