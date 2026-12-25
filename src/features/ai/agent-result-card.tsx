"use client";

import * as React from "react";
import { Sparkles } from "lucide-react";
import { formatDateBD } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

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

export function AgentResultCard({
  title,
  result,
  onUseDraft,
}: AgentResultCardProps) {
  return (
    <Card className="border-primary/25">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
            <CardTitle>{title}</CardTitle>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={result.mode === "live" ? "success" : "warning"}>
              {result.mode === "live"
                ? `Live: ${result.provider ?? "ai"} (${result.model ?? "model"})`
                : "Fallback: Verified Data"}
            </Badge>
            <span className="text-xs text-muted-foreground">
              {formatDateBD(result.generatedAt)}
            </span>
          </div>
        </div>
        <CardDescription className="pt-1 text-foreground">
          {result.output.summary}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {result.output.suggestions.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Recommendations
            </p>
            <ul className="space-y-1.5">
              {result.output.suggestions.map((s, idx) => (
                <li
                  key={idx}
                  className="flex flex-wrap items-start justify-between gap-2 rounded-md border border-border bg-secondary/40 px-3 py-2"
                >
                  <span>{s.text}</span>
                  <div className="flex gap-1">
                    {s.evidenceIds.map((id) => (
                      <Badge key={id} variant="outline">
                        {id}
                      </Badge>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {result.evidence.length > 0 && (
          <div className="space-y-1.5 border-t border-border pt-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Verified Source Facts
            </p>
            <div className="space-y-1 text-xs text-muted-foreground">
              {result.evidence.map((ev) => (
                <p key={ev.id}>
                  <strong className="text-foreground">{ev.id}:</strong> {ev.text}
                </p>
              ))}
            </div>
          </div>
        )}

        {onUseDraft && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => onUseDraft(result.output.summary)}
          >
            Copy Summary to Clipboard
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
