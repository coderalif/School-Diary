import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { runBoundedAgent, validateAgentOutput } from "../src/modules/ai/agent.ts";
import { completeWithGateway, ProviderError } from "../src/modules/ai/gateway.ts";

const sampleFacts = [
  { id: "E1", text: "Attendance: 22 present, 2 late, 1 absent out of 25 students." },
  { id: "E2", text: "Math diary: Fractions (Due: 27/12/2026)." },
];

describe("EJP-14 — Bounded AI Agent & Evidence Validation", () => {
  it("returns deterministic fallback when AI is disabled or fails", async () => {
    const res = await runBoundedAgent({
      task: "Summarize classroom brief.",
      read: async () => sampleFacts,
      complete: async () =>
        completeWithGateway("sys", JSON.stringify({ facts: sampleFacts }), {
          AI_AGENTS_ENABLED: "false",
        }),
    });

    assert.equal(res.mode, "fallback");
    assert.equal(res.output.summary, "AI unavailable — showing verified records.");
    assert.equal(res.evidence.length, 2);
  });

  it("skips model call and returns empty summary when facts are empty", async () => {
    let called = false;
    const res = await runBoundedAgent({
      task: "Summarize classroom brief.",
      read: async () => [],
      complete: async () => {
        called = true;
        throw new Error("Should not be called");
      },
    });

    assert.equal(called, false);
    assert.equal(res.mode, "fallback");
    assert.equal(res.output.summary, "No matching records found.");
  });

  it("rejects unknown evidenceIds and malformed JSON, falling back safely", async () => {
    assert.throws(() =>
      validateAgentOutput(
        JSON.stringify({
          summary: "Summary",
          suggestions: [{ text: "Check math", evidenceIds: ["E99"] }],
        }),
        sampleFacts
      )
    );

    const res = await runBoundedAgent({
      task: "Summarize classroom brief.",
      read: async () => sampleFacts,
      complete: async () => ({
        text: "not-valid-json",
        provider: "openrouter",
        model: "openrouter/free",
      }),
    });
    assert.equal(res.mode, "fallback");
  });

  it("returns live output when provider returns valid schema + permitted evidenceIds", async () => {
    const res = await runBoundedAgent({
      task: "Summarize classroom brief.",
      read: async () => sampleFacts,
      complete: async () => ({
        text: JSON.stringify({
          summary: "22 students present today; Math homework on Fractions is due 27/12/2026.",
          suggestions: [
            { text: "Follow up on the 1 absent student.", evidenceIds: ["E1"] },
            { text: "Remind class about Fractions due date.", evidenceIds: ["E2"] },
          ],
        }),
        provider: "openrouter",
        model: "openrouter/free",
      }),
    });

    assert.equal(res.mode, "live");
    assert.equal(res.provider, "openrouter");
    assert.equal(res.output.suggestions.length, 2);
  });
});

describe("EJP-14 — AI Gateway Retry & 429 Policy", () => {
  it("never retries 429 across providers, but retries once on transient 500", async () => {
    let calls = 0;
    await assert.rejects(
      () =>
        completeWithGateway(
          "sys",
          "data",
          {
            AI_AGENTS_ENABLED: "true",
            AI_PROVIDER: "openrouter",
            AI_FALLBACK_PROVIDER: "groq",
            OPENROUTER_API_KEY: "k1",
            GROQ_API_KEY: "k2",
            GROQ_MODEL: "openai/gpt-oss-20b",
          },
          async () => {
            calls += 1;
            return new Response("rate limited", { status: 429 });
          }
        ),
      (err: unknown) => err instanceof ProviderError && !err.retryable
    );
    assert.equal(calls, 1);

    let retryCalls = 0;
    const ok = await completeWithGateway(
      "sys",
      "data",
      {
        AI_AGENTS_ENABLED: "true",
        AI_PROVIDER: "openrouter",
        AI_FALLBACK_PROVIDER: "groq",
        OPENROUTER_API_KEY: "k1",
        GROQ_API_KEY: "k2",
        GROQ_MODEL: "openai/gpt-oss-20b",
      },
      async () => {
        retryCalls += 1;
        if (retryCalls === 1) return new Response("err", { status: 503 });
        return new Response(
          JSON.stringify({
            model: "openai/gpt-oss-20b",
            choices: [{ message: { content: "ok" } }],
          }),
          { status: 200 }
        );
      }
    );
    assert.equal(retryCalls, 2);
    assert.equal(ok.provider, "groq");
  });
});
