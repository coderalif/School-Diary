import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  markAttendanceSchema,
  toDhakaDateKey,
} from "../src/modules/attendance/schema.ts";
import { createDiaryEntrySchema } from "../src/modules/diary/schema.ts";
import {
  createRoutineSlotSchema,
  detectRoutineConflicts,
  type RoutineSlotCandidate,
} from "../src/modules/academics/routine-conflict.ts";

describe("Phase 5 — Attendance & Digital Diary Schemas", () => {
  it("normalizes UTC timestamps to Asia/Dhaka YYYY-MM-DD dateKey", () => {
    // 2026-05-10T20:30:00Z is 2026-05-11T02:30:00+06:00 in Dhaka
    const dhakaKey = toDhakaDateKey("2026-05-10T20:30:00.000Z");
    assert.equal(dhakaKey, "2026-05-11");
  });

  it("validates attendance bulk payload and diary entries", () => {
    const att = markAttendanceSchema.parse({
      sessionId: "sess-2026",
      classId: "cls-6",
      sectionId: "sec-a",
      dateKey: "2026-05-11",
      entries: [{ studentId: "stu-1", status: "PRESENT" }],
    });
    assert.equal(att.entries[0].status, "PRESENT");

    const diary = createDiaryEntrySchema.parse({
      sessionId: "sess-2026",
      classId: "cls-6",
      sectionId: "sec-a",
      subjectId: "sub-math",
      dateKey: "2026-05-11",
      title: "Chapter 4: Fractions",
      homework: "Solve Ex 4.2 Q1-Q5",
    });
    assert.equal(diary.title, "Chapter 4: Fractions");
  });
});

describe("Phase 5 — Routine Conflict Detection", () => {
  const existing: RoutineSlotCandidate[] = [
    {
      dayOfWeek: "SUN",
      startTime: "08:30",
      endTime: "09:15",
      teacherId: "tch-1",
      roomNo: "101",
      classId: "cls-6",
      sectionId: "sec-a",
    },
  ];

  it("detects teacher, room, and section overlaps", () => {
    const conflicts = detectRoutineConflicts(
      {
        dayOfWeek: "SUN",
        startTime: "09:00",
        endTime: "09:45",
        teacherId: "tch-1",
        roomNo: "101",
        classId: "cls-6",
        sectionId: "sec-a",
      },
      existing
    );

    const types = conflicts.map((c) => c.type);
    assert.ok(types.includes("TEACHER_CONFLICT"));
    assert.ok(types.includes("ROOM_CONFLICT"));
    assert.ok(types.includes("SECTION_CONFLICT"));
  });

  it("allows back-to-back non-overlapping periods and validates endTime > startTime", () => {
    const backToBack = detectRoutineConflicts(
      {
        dayOfWeek: "SUN",
        startTime: "09:15",
        endTime: "10:00",
        teacherId: "tch-1",
        roomNo: "101",
        classId: "cls-6",
        sectionId: "sec-a",
      },
      existing
    );
    assert.equal(backToBack.length, 0);

    assert.throws(() =>
      createRoutineSlotSchema.parse({
        sessionId: "s1",
        classId: "c1",
        sectionId: "sec1",
        dayOfWeek: "SUN",
        periodNo: 1,
        startTime: "10:00",
        endTime: "09:00",
        subjectId: "sub1",
        teacherId: "t1",
        roomNo: "101",
      })
    );
  });
});
