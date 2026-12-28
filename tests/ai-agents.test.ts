import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { runBoundedAgent, validateAgentOutput } from "../src/modules/ai/agent.ts";
import {
  assistantInputSchema,
  buildDeterministicAssistantFallback,
  classifyAssistantIntent,
  getFollowUpSuggestions,
  getSuggestedRoutesForRole,
  matchWorkflowHelp,
  validateAssistantOutput,
} from "../src/modules/ai/assistant-core.ts";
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

describe("School Diary Assistant — Multilingual, RBAC Routes & Safety", () => {
  it("classifies English, Bangla, and Banglish queries cleanly", () => {
    assert.deepEqual(classifyAssistantIntent("Amar ajker homework ki ki?"), ["diary"]);
    assert.deepEqual(classifyAssistantIntent("আজকের উপস্থিতি ও নোটিশ দেখাও"), ["attendance", "notices"]);
    assert.deepEqual(classifyAssistantIntent("Draft a parent notice about fees"), ["billing", "notices", "draft"]);
    assert.deepEqual(classifyAssistantIntent("Hello assistant"), ["chat"]);
    assert.deepEqual(classifyAssistantIntent("School status summary"), ["overview"]);
  });

  it("scopes suggested routes strictly by role", () => {
    const accRoutes = getSuggestedRoutesForRole("ACCOUNTANT", ["exams", "billing"]);
    assert.ok(accRoutes.every((r) => r.href.startsWith("/accountant")));

    const stuRoutes = getSuggestedRoutesForRole("STUDENT", ["diary", "billing"]);
    assert.ok(stuRoutes.every((r) => r.href.startsWith("/student")));
  });

  it("validates structured assistant output and rejects unknown evidence IDs", () => {
    const routes = getSuggestedRoutesForRole("TEACHER", ["diary"]);
    const followUps = getFollowUpSuggestions("TEACHER", ["diary"]);
    assert.throws(() =>
      validateAssistantOutput(
        JSON.stringify({
          answer: "Here is your summary.",
          highlights: [{ text: "Invented item", evidenceIds: ["E99"] }],
        }),
        sampleFacts,
        routes,
        followUps
      )
    );

    const valid = validateAssistantOutput(
      JSON.stringify({
        answer: "22 students are present and Math homework is due 27/12/2026.",
        highlights: [{ text: "Math Fractions homework", evidenceIds: ["E2"] }],
        draft: {
          kind: "diary",
          title: "Homework Reminder",
          body: "Please complete Fractions exercises.",
        },
        followUps: ["Draft a parent message"],
      }),
      sampleFacts,
      routes,
      followUps
    );
    assert.equal(valid.draft?.kind, "diary");
    assert.equal(valid.highlights[0]?.evidenceIds[0], "E2");
    assert.equal(valid.followUps[0], "Draft a parent message");
  });

  it("handles casual Banglish chat and step-by-step workflow troubleshooting", () => {
    assert.ok(classifyAssistantIntent("Hi! Tumi ke?").includes("chat"));
    assert.ok(
      classifyAssistantIntent("Published exam marks edit parchi na somossa").includes("troubleshoot")
    );

    const help = matchWorkflowHelp("marks locked cannot edit", "TEACHER", "/teacher/marks");
    assert.equal(help[0]?.id, "help-exam-lock");

    const chatFallback = buildDeterministicAssistantFallback({
      question: "Hi! Tumi ki korte paro?",
      role: "STUDENT",
      facts: [],
      intents: ["chat"],
    });
    assert.ok(chatFallback.answer.includes("Schoora AI"));
    assert.ok(chatFallback.followUps.length > 0);

    const helpFallback = buildDeterministicAssistantFallback({
      question: "Published exam marks edit korte parchi na",
      role: "TEACHER",
      facts: [],
      intents: ["troubleshoot", "exams"],
      currentPath: "/teacher/marks",
    });
    assert.ok(helpFallback.answer.includes("Step-by-step solution:"));
    assert.ok(helpFallback.answer.includes("Unlock Marks"));
  });

  it("builds deterministic fallback with draft preview only for authorized staff", () => {
    const adminFallback = buildDeterministicAssistantFallback({
      question: "Draft a notice about attendance",
      role: "SCHOOL_ADMIN",
      facts: sampleFacts,
      intents: ["attendance", "draft"],
    });
    assert.equal(adminFallback.draft?.kind, "notice");

    const studentFallback = buildDeterministicAssistantFallback({
      question: "Draft a notice",
      role: "STUDENT",
      facts: sampleFacts,
      intents: ["draft"],
    });
    assert.equal(studentFallback.draft, undefined);

    const teacherMcqFallback = buildDeterministicAssistantFallback({
      question: "Generate 10 MCQs about algebra",
      role: "TEACHER",
      facts: sampleFacts,
      intents: ["exams", "draft"],
    });
    assert.equal(teacherMcqFallback.draft?.kind, "lesson");

    const parsedInput = assistantInputSchema.parse({
      question: "Oitar details dao",
      history: [{ role: "user", text: "Amar ajker homework ki ki?" }],
    });
    assert.equal(parsedInput.history?.length, 1);

    assert.ok(
      classifyAssistantIntent("Explain Newton's physics formula step by step").includes("knowledge")
    );
    const knowledgeFallback = buildDeterministicAssistantFallback({
      question: "Explain quadratic equation formula",
      role: "STUDENT",
      facts: [],
      intents: ["knowledge"],
    });
    assert.ok(knowledgeFallback.answer.includes("Study Planner"));

    const studentHelp = buildDeterministicAssistantFallback({
      question: "আমার ক্লাস রুটিন বা রেজাল্ট কীভাবে দেখবো?",
      role: "STUDENT",
      facts: [],
      intents: ["troubleshoot", "routine", "exams"],
    });
    assert.ok(studentHelp.answer.includes("Results"));
  });
});
