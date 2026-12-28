"use client";

import * as React from "react";
import { Sparkles, Zap } from "lucide-react";
import { formatDateBD } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export interface AgentResultPayload {
  output: {
    summary: string;
    suggestions: { text: string; evidenceIds: string[] }[];
  };
  mode: "live" | "fallback";
  provider?: string;
  model?: string;
  evidence: { id: string; text: string }[];
  generatedAt: string;
}

interface AgentResultCardProps {
  title: string;
  result: AgentResultPayload;
  onUseDraft?: (draftText: string) => void;
}

export function AgentResultCard({ title, result, onUseDraft }: AgentResultCardProps) {
  return (
    <Card className="animate-fade-up overflow-hidden border-violet-500/25 bg-gradient-to-br from-blue-500/[0.04] via-violet-500/[0.03] to-transparent">
      <CardHeader className="pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-xs">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </div>
            <CardTitle className="text-base">{title}</CardTitle>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={result.mode === "live" ? "success" : "warning"}>
              {result.mode === "live" ? (
                <span className="flex items-center gap-1">
                  <Zap className="h-3 w-3" />
                  {result.provider ?? "AI"} · {result.model ?? "model"}
                </span>
              ) : (
                "Fallback: Verified Data"
              )}
            </Badge>
            <span className="text-xs text-muted-foreground">{formatDateBD(result.generatedAt)}</span>
          </div>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-foreground">
          {result.output.summary}
        </p>
      </CardHeader>

      <CardContent className="space-y-5">
        {result.output.suggestions.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Recommendations
            </p>
            <ul className="space-y-2">
              {result.output.suggestions.map((s, idx) => (
                <li
                  key={idx}
                  className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-border bg-secondary/50 px-4 py-3 text-sm"
                >
                  <span className="leading-relaxed">{s.text}</span>
                  <div className="flex flex-wrap gap-1">
                    {s.evidenceIds.map((id) => (
                      <Badge key={id} variant="outline" className="text-[10px]">{id}</Badge>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {result.evidence.length > 0 && (
          <div className="space-y-2 rounded-xl border border-border/60 bg-secondary/30 p-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Verified Source Facts
            </p>
            <div className="space-y-1.5 text-xs text-muted-foreground">
              {result.evidence.map((ev) => (
                <p key={ev.id} className="leading-relaxed">
                  <strong className="font-semibold text-foreground">{ev.id}:</strong> {ev.text}
                </p>
              ))}
            </div>
          </div>
        )}

        {onUseDraft && (
          <Button type="button" size="sm" variant="outline" onClick={() => onUseDraft(result.output.summary)}>
            Copy Summary to Clipboard
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
