import { describe, expect, it } from "vitest";
import { days } from "@/content/days";
import { outline } from "@/content/outline";
import { pauseStruggles, crisisResources } from "@/content/support";

describe("30-day journey content", () => {
  it("has exactly 30 days, in order, matching the public outline", () => {
    expect(days).toHaveLength(30);
    days.forEach((d, i) => {
      expect(d.day).toBe(i + 1);
      expect(d.title).toBe(outline[i].title);
      expect(d.week).toBe(outline[i].week);
    });
  });

  it("every day has the full session structure", () => {
    for (const d of days) {
      expect(d.checkInPrompt.length).toBeGreaterThan(10);
      expect(d.learn.body.length).toBeGreaterThanOrEqual(2);
      expect(d.learn.basedOn.length).toBeGreaterThan(3);
      expect(d.activity.intro.length).toBeGreaterThan(10);
      expect(d.realWorld.body.length).toBeGreaterThan(10);
      expect(d.reflection.prompts.length).toBeGreaterThanOrEqual(1);
      expect(d.oneMinute.steps.length).toBeGreaterThanOrEqual(2);
      expect(d.completion.length).toBeGreaterThan(5);
    }
  });

  it("includes all eight named mini-game systems", () => {
    const kinds = new Set(days.map((d) => d.activity.kind));
    const decks = new Set(days.flatMap((d) => (d.activity.kind === "card-sort" ? [d.activity.deck.id] : [])));
    expect(decks.has("fact-or-fear")).toBe(true); // Game 1
    expect(kinds.has("ride-the-wave")).toBe(true); // Game 2
    expect(kinds.has("garden")).toBe(true); // Game 3
    expect(decks.has("what-can-i-control")).toBe(true); // Game 4
    expect(kinds.has("universe")).toBe(true); // Game 5
    expect(kinds.has("room")).toBe(true); // Game 6
    expect(kinds.has("post-office")).toBe(true); // Game 7
    expect(kinds.has("next-step")).toBe(true); // Game 8
  });

  it("card-sort decks reference only real bins", () => {
    for (const d of days) {
      if (d.activity.kind !== "card-sort") continue;
      const bins = new Set(d.activity.deck.bins.map((b) => b.id));
      for (const c of d.activity.deck.cards) {
        if (!d.activity.deck.openEnded) expect(c.accepted.length).toBeGreaterThan(0);
        c.accepted.forEach((a) => expect(bins.has(a)).toBe(true));
      }
    }
  });

  it("avoids cure / guarantee / diagnosis language", () => {
    const text = JSON.stringify(days).toLowerCase();
    for (const banned of ["guarantee", "cured", "fully healed", "% healed", "you are depressed", "diagnos"]) {
      expect(text).not.toContain(banned);
    }
  });

  it("emergency pause covers every listed struggle and crisis resources include 988 and 911", () => {
    expect(pauseStruggles.map((p) => p.label)).toEqual([
      "I want to text them", "I miss them", "I keep checking their profile", "I'm overthinking",
      "I feel lonely tonight", "I feel rejected", "I'm angry", "I feel emotionally overwhelmed",
    ]);
    const ids = crisisResources.map((c) => c.id);
    expect(ids).toContain("988");
    expect(ids).toContain("911");
  });
});
