import { describe, expect, it } from "vitest";
import { boundarySummary, currentDay, dayAccess, mergeProgress, moodInsights, type ProgressMap } from "@/lib/journey";

const done = (completedAt = "2026-12-01T10:00:00Z") => ({ status: "completed" as const, step: 6, oneMinute: false, completedAt, updatedAt: completedAt });

describe("journey access", () => {
  it("opens day 1 and gates later days on the previous day, not the calendar", () => {
    const p: ProgressMap = {};
    expect(dayAccess(1, p, true)).toBe("open");
    expect(dayAccess(2, p, true)).toBe("upcoming");
    p[1] = done();
    expect(dayAccess(2, p, true)).toBe("open");
  });

  it("missed days never reset progress", () => {
    const p: ProgressMap = { 1: done("2026-01-01T00:00:00Z"), 2: done("2026-01-02T00:00:00Z") };
    // months pass...
    expect(currentDay(p)).toBe(3);
    expect(dayAccess(1, p, true)).toBe("completed");
    expect(dayAccess(3, p, true)).toBe("open");
  });

  it("every day, including Day 1, requires premium", () => {
    expect(dayAccess(1, {}, false)).toBe("premium");
    expect(dayAccess(1, {}, true)).toBe("open");
    const p: ProgressMap = { 1: done(), 2: done(), 3: done() };
    expect(dayAccess(4, p, false)).toBe("premium");
    expect(dayAccess(4, p, true)).toBe("open");
  });

  it("resumes an in-progress day first", () => {
    const p: ProgressMap = { 1: done(), 2: { status: "in_progress", step: 3, oneMinute: false, completedAt: null, updatedAt: "x" } };
    expect(currentDay(p)).toBe(2);
  });

  it("merge never downgrades a completed day", () => {
    const a: ProgressMap = { 1: done() };
    const b: ProgressMap = { 1: { status: "in_progress", step: 1, oneMinute: false, completedAt: null, updatedAt: "2027-01-01T00:00:00Z" } };
    expect(mergeProgress(a, b)[1].status).toBe("completed");
    expect(mergeProgress(b, a)[1].status).toBe("completed");
  });
});

describe("boundary tracker", () => {
  it("contact events never reset the total day count", () => {
    const now = new Date("2026-12-11T12:00:00");
    const events = [
      { id: "1", type: "urge_managed" as const, strategy: "Rode the wave", note: null, createdAt: "2026-12-05T10:00:00Z" },
      { id: "2", type: "contact" as const, strategy: null, note: null, createdAt: "2026-12-08T10:00:00Z" },
    ];
    const s = boundarySummary("2026-12-01T00:00:00", events, now);
    expect(s.totalDays).toBe(10);
    expect(s.contacts).toBe(1);
    expect(s.urgesManaged).toBe(1);
    expect(s.topStrategies).toEqual(["Rode the wave"]);
  });
});

describe("insights", () => {
  it("returns descriptive patterns, no scores", () => {
    const r = moodInsights(
      [
        { id: "a", mood: 2, feelings: ["Sad"], context: "checkin", day: null, createdAt: "2026-12-01T10:00:00Z" },
        { id: "b", mood: 4, feelings: ["Sad", "Hopeful"], context: "checkin", day: null, createdAt: "2026-12-09T10:00:00Z" },
      ],
      [{ game: "ride-the-wave" }, { game: "ride-the-wave" }],
    );
    expect(r.commonFeelings[0]).toEqual({ feeling: "Sad", count: 2 });
    expect(r.favouriteTools[0].game).toBe("ride-the-wave");
    expect(r.weekly).toHaveLength(2);
    expect(JSON.stringify(r)).not.toMatch(/heal|score|percent/i);
  });
});
