import { describe, expect, it } from "vitest";
import { createScriptedGuide, LESSONS } from "@/lib/guide/scripted";
import type { GuideContext, GuideTurn } from "@/lib/guide/types";
import type { JourneyDay } from "@/content/types";

const day: JourneyDay = {
  day: 1, week: 1, title: "Getting through today", checkInPrompt: "How are you?",
  learn: { heading: "One moment at a time", body: ["Para one.", "Para two."], basedOn: "DBT" },
  activity: { kind: "feelings-need", intro: "Name what you feel." },
  realWorld: { title: "Drink water", body: "Have a glass of water." },
  reflection: { prompts: ["What would make today slightly easier?"] },
  oneMinute: { title: "x", steps: ["a"] },
  completion: "done",
};

const ctx = (over: Partial<GuideContext> = {}): GuideContext => ({
  name: "Sam", currentDay: 1, dayTitle: day.title, activityLabel: "Name it", access: "open", premium: false, completedCount: 0,
  loadDay: async () => day, ...over,
});

const banned = /guarantee|cure|diagnos|988|911/i;
const allText = (t: GuideTurn) => [...t.messages, ...(t.links ?? []).map((l) => l.label), ...t.options.map((o) => o.label)].join(" ");

describe("scripted guide", () => {
  it("greets by name and offers the menu", async () => {
    const t = await createScriptedGuide().start(ctx());
    expect(t.messages[0]).toContain("Hi Sam");
    expect(t.options.map((o) => o.id)).toContain("today");
  });

  it("walks through today's lesson to the exercise link", async () => {
    const g = createScriptedGuide();
    let t = await g.reply(ctx(), { optionId: "today" });
    expect(t.messages[0]).toBe("Today is Day 1: Getting through today.");
    t = await g.reply(ctx(), { optionId: "today:p:0" });
    expect(t.messages).toEqual(["Para one."]);
    t = await g.reply(ctx(), { optionId: "today:p:1" });
    expect(t.options[0].id).toBe("today:exercise");
    t = await g.reply(ctx(), { optionId: "today:exercise" });
    expect(t.links?.[0].href).toBe("/journey/1");
    t = await g.reply(ctx(), { optionId: "today:reflect" });
    expect(t.messages.join(" ")).toContain("slightly easier");
  });

  it("never loads premium content for a locked day", async () => {
    let loaded = false;
    const t = await createScriptedGuide().reply(ctx({ currentDay: 4, access: "premium", loadDay: async () => { loaded = true; return day; } }), { optionId: "today" });
    expect(loaded).toBe(false);
    expect(t.links?.[0].href).toBe("/unlock");
  });

  it("routes typed words by keyword and admits its limits otherwise", async () => {
    const g = createScriptedGuide();
    expect((await g.reply(ctx(), { text: "I really want to text my ex" })).options[0].id).toBe("urge:why:closure");
    expect((await g.reply(ctx(), { text: "I can't sleep" })).links?.[0].href).toBe("/support/night");
    expect((await g.reply(ctx(), { text: "blue" })).messages[0]).toContain("scripted guide");
  });

  it("every reachable option produces a non-empty, safe reply", async () => {
    const g = createScriptedGuide();
    const seen = new Set<string>();
    const queue = ["menu"];
    while (queue.length) {
      const id = queue.shift()!;
      if (seen.has(id)) continue;
      seen.add(id);
      const t = await g.reply(ctx(), { optionId: id });
      expect(t.messages.length, id).toBeGreaterThan(0);
      expect(t.options.length, id).toBeGreaterThan(0);
      expect(allText(t), id).not.toMatch(banned);
      for (const o of t.options) queue.push(o.id);
    }
    expect(seen.size).toBeGreaterThan(30);
    for (const l of LESSONS) expect(seen.has(`lessons:${l.id}:${l.steps.length - 1}`)).toBe(true);
  });
});
