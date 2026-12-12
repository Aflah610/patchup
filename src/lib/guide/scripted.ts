import type { JourneyDay } from "@/content/types";
import type { GuideContext, GuideEngine, GuideOption, GuideTurn } from "./types";

/**
 * Scripted guide: every reply is pre-written. Runs entirely on the device and costs nothing.
 * Free text is matched against a few keywords only; it is never stored or sent anywhere.
 */

const o = (id: string, label: string): GuideOption => ({ id, label });
const BACK = o("menu", "Something else");

const MENU: GuideOption[] = [
  o("today", "Walk me through today's lesson"),
  o("urge", "I want to text them"),
  o("hard", "I'm having a hard moment"),
  o("lessons", "Teach me something short"),
  o("tools", "Help me pick a tool"),
  o("how", "How does Patchup work?"),
];

type Lesson = { id: string; title: string; steps: string[]; tryIt: { href: string; label: string } };

export const LESSONS: Lesson[] = [
  {
    id: "urges",
    title: "Why the urge to text feels so strong",
    steps: [
      "After a breakup, your brain is used to getting comfort from one person. When that's gone, it keeps reaching for them, a bit like a habit looking for its usual reward.",
      "Urges tend to behave like waves. They build, peak and then ease, often within minutes, even if it doesn't feel that way while you're in it.",
      "You don't have to fight the wave or obey it. Noticing it, naming it and waiting it out is a skill, and it gets easier with practice.",
    ],
    tryIt: { href: "/support/wave", label: "Try Ride the Wave" },
  },
  {
    id: "thoughts",
    title: "Thoughts aren't always facts",
    steps: [
      "When we're hurting, thoughts like 'I'll never find anyone' or 'It was all my fault' can feel completely true.",
      "Some thoughts are observations: things that happened. Others are predictions or assumptions: guesses our mind makes, usually on our worst day.",
      "You don't have to argue with every thought. Just asking 'Is this a fact, or a fear?' can loosen its grip a little.",
    ],
    tryIt: { href: "/support/fact-or-fear", label: "Try Fact or Fear?" },
  },
  {
    id: "grief",
    title: "Grief comes in waves, not stages",
    steps: [
      "You can grieve a relationship even if ending it was the right call. You're also grieving routines, plans and the future you pictured.",
      "Grief rarely moves in a straight line. A good week can be followed by a hard day. That isn't going backwards.",
      "Making a little room for the feeling, instead of pushing it away, often makes it easier to carry.",
    ],
    tryIt: { href: "/support/letters", label: "Write an unsent letter" },
  },
  {
    id: "compassion",
    title: "Self-compassion isn't going easy on yourself",
    steps: [
      "Many people worry that being kind to themselves means letting themselves off the hook.",
      "It's closer to the opposite. People who treat their mistakes with kindness tend to learn from them more, because they're not busy defending against shame.",
      "A simple start: talk to yourself the way you'd talk to a close friend going through the same thing.",
    ],
    tryIt: { href: "/support/journal", label: "Open your journal" },
  },
  {
    id: "action",
    title: "Why small actions help low mood",
    steps: [
      "When we feel low, we tend to stop doing things. That's understandable, but it can keep the low mood going.",
      "Doing something small and meaningful, before you feel like it, can slowly bring energy and enjoyment back. Motivation often follows action, not the other way round.",
      "Small really does count: a short walk, a shower, a message to a friend.",
    ],
    tryIt: { href: "/support/garden", label: "Plant something in your garden" },
  },
  {
    id: "boundaries",
    title: "Boundaries you can actually keep",
    steps: [
      "A boundary is a decision about what you'll do, not a rule for the other person.",
      "It doesn't have to be no contact. If you share children, a home or a workplace, limited contact with clear limits can be the realistic choice.",
      "The best boundary is one you can keep on a hard night. Start smaller than you think.",
    ],
    tryIt: { href: "/support/boundaries", label: "Open the boundary tracker" },
  },
];

const URGE_REASONS: Record<string, string> = {
  closure: "That makes sense. Wanting answers is very human. The hard part is that a message rarely brings the closure we hope for, and it can reopen things. Writing the questions down first can help you see what you really need.",
  comfort: "Of course. They used to be where comfort came from. That need is real, it just might be met somewhere safer tonight: a friend, something warm, a familiar show.",
  check: "Wanting to know they're okay shows you care. It's also okay to let that care stay with you, without acting on it right now.",
  hurt: "When it hurts this much, reaching out can feel like the only way to make it stop. Often the feeling eases on its own if you can give it a little time.",
  unsure: "That's okay. Sometimes the urge arrives before we know what it's about. Giving it a few minutes can make it clearer.",
};

const KEYWORDS: [RegExp, string][] = [
  [/\b(text|message|call|dm|contact|reach out|ex)\b/i, "urge"],
  [/\b(sleep|night|awake|insomnia)\b/i, "hard:night"],
  [/\b(lonely|alone|nobody)\b/i, "hard:lonely"],
  [/\b(angry|mad|furious|rage)\b/i, "hard:angry"],
  [/\b(overthink|thinking|thoughts|spiral)\b/i, "hard:overthinking"],
  [/\b(overwhelm|too much|panic|can't cope|cant cope)\b/i, "hard:overwhelmed"],
  [/\b(lesson|today|day)\b/i, "today"],
  [/\b(learn|teach|why)\b/i, "lessons"],
];

export function createScriptedGuide(): GuideEngine {
  let lessonDay: JourneyDay | null = null;

  async function node(id: string, ctx: GuideContext): Promise<GuideTurn> {
    const [head, a, b] = id.split(":");
    switch (head) {
      case "menu":
        return { messages: ["What would help right now?"], options: MENU };

      case "today": {
        const n = ctx.currentDay;
        if (ctx.access === "premium") {
          return {
            messages: [
              `You're up to Day ${n}: ${ctx.dayTitle}. That day is part of the full journey.`,
              "Everything for hard moments stays free, and I'm happy to teach you a short lesson in the meantime.",
            ],
            links: [{ href: "/unlock", label: "See the full journey" }],
            options: [o("lessons", "Teach me something short"), o("tools", "Help me pick a tool"), BACK],
          };
        }
        if (!a) {
          lessonDay = await ctx.loadDay(n);
          if (!lessonDay) {
            return { messages: ["I couldn't load today's lesson. You might be offline."], links: [{ href: `/journey/${n}`, label: `Open Day ${n}` }], options: [BACK] };
          }
          return {
            messages: [`Today is Day ${n}: ${lessonDay.title}.`, `The idea in one line: ${lessonDay.learn.heading.toLowerCase()}.`],
            options: [o("today:p:0", "Tell me more"), o("today:exercise", "Skip to the exercise")],
          };
        }
        const d = lessonDay ?? (lessonDay = await ctx.loadDay(n));
        if (!d) return node("menu", ctx);
        if (a === "p") {
          const i = Number(b);
          const last = i >= d.learn.body.length - 1;
          return {
            messages: [d.learn.body[i]],
            options: last
              ? [o("today:exercise", "What's the exercise?")]
              : [o(`today:p:${i + 1}`, "Go on"), o("today:exercise", "Skip to the exercise")],
          };
        }
        if (a === "exercise") {
          return {
            messages: [d.activity.intro, `It draws on ${d.learn.basedOn}. Most days take about ten minutes, and there's a one-minute version if today is hard.`],
            links: [{ href: `/journey/${n}`, label: `Start Day ${n}` }],
            options: [o("today:step", "What's today's real-world step?"), o("today:reflect", "What should I reflect on?"), BACK],
          };
        }
        if (a === "step") {
          return { messages: [`${d.realWorld.title}.`, d.realWorld.body], links: [{ href: `/journey/${n}`, label: `Start Day ${n}` }], options: [o("today:reflect", "What should I reflect on?"), BACK] };
        }
        if (a === "reflect") {
          return {
            messages: ["Here's a question to sit with. You can write your answer at the end of the day's session, or just think about it.", `"${d.reflection.prompts[0]}"`],
            links: [{ href: `/journey/${n}`, label: `Start Day ${n}` }],
            options: [BACK],
          };
        }
        return node("menu", ctx);
      }

      case "urge": {
        if (!a) {
          return {
            messages: ["Thanks for telling me. Nothing has to happen right now.", "Can I ask what you're hoping the message would give you?"],
            options: [o("urge:why:closure", "Answers or closure"), o("urge:why:comfort", "Comfort"), o("urge:why:check", "To know they're okay"), o("urge:why:hurt", "For the hurt to stop"), o("urge:why:unsure", "I'm not sure")],
          };
        }
        if (a === "why") {
          return {
            messages: [URGE_REASONS[b] ?? URGE_REASONS.unsure, "Would you try one of these first? You can still decide afterwards."],
            links: [
              { href: "/support/wave", label: "Ride the Wave (3 minutes)" },
              { href: "/support/letters", label: "Write it as an unsent letter" },
            ],
            options: [o("urge:wait", "I'll wait 20 minutes"), o("urge:still", "I still want to send it"), BACK],
          };
        }
        if (a === "wait") {
          return {
            messages: ["Good call. Set a timer if it helps. Do something with your hands in the meantime: tidy one thing, make a drink, step outside.", "When the 20 minutes are up, check in with yourself again. Whatever you decide then is your choice."],
            options: [o("hard", "I'm still finding it hard"), BACK],
          };
        }
        if (a === "still") {
          return {
            messages: [
              "That's honest, and it's your decision. Reaching out doesn't undo your progress here, and nothing resets.",
              "If you do send it, it can help to read it once more tomorrow morning first, or to keep it short and kind.",
              "If it doesn't go the way you hoped, come back and we'll look at what helps next.",
            ],
            links: [{ href: "/support/setback", label: "Setback support" }],
            options: [BACK],
          };
        }
        return node("menu", ctx);
      }

      case "hard": {
        if (!a) {
          return {
            messages: ["I'm sorry it's hard right now. Which of these is closest?"],
            options: [o("hard:overwhelmed", "Everything feels like too much"), o("hard:lonely", "Lonely"), o("hard:night", "I can't sleep"), o("hard:angry", "Angry"), o("hard:overthinking", "Overthinking")],
          };
        }
        const map: Record<string, { say: string[]; link: { href: string; label: string } }> = {
          overwhelmed: { say: ["When everything is too much, the first job is just getting through the next few minutes.", "Emergency Pause takes about two minutes and works without signing in."], link: { href: "/pause", label: "Open Emergency Pause" } },
          lonely: { say: ["Loneliness after a breakup can feel physical. It's one of the hardest parts.", "Putting it into words can take a little of the weight off, and then maybe one short message to someone kind."], link: { href: "/support/journal", label: "Write it in your journal" } },
          night: { say: ["Nights are often the hardest. Everything is quieter, so the thoughts are louder.", "Night Comfort is dim and slow on purpose: breathing, a body scan and kind words for tonight."], link: { href: "/support/night", label: "Open Night Comfort" } },
          angry: { say: ["Anger makes sense. It often shows up when something mattered and got hurt.", "Writing what you'd want to say, without sending it, lets the anger out somewhere safe."], link: { href: "/support/letters", label: "Write an unsent letter" } },
          overthinking: { say: ["Going over it again and again is your mind trying to solve something. Sometimes there's nothing left to solve.", "Looking at one thought closely, as a detective would, can help it lose some of its pull."], link: { href: "/support/detective", label: "Open Thought Detective" } },
        };
        const m = map[a];
        if (!m) return node("hard", ctx);
        return { messages: m.say, links: [m.link], options: [o("hard", "Something else is going on"), BACK] };
      }

      case "lessons": {
        if (!a) {
          return { messages: ["Pick one. Each takes about a minute."], options: [...LESSONS.map((l) => o(`lessons:${l.id}:0`, l.title)), BACK] };
        }
        const lesson = LESSONS.find((l) => l.id === a);
        if (!lesson) return node("lessons", ctx);
        const i = Number(b ?? 0);
        const last = i >= lesson.steps.length - 1;
        return {
          messages: [lesson.steps[i]],
          links: last ? [lesson.tryIt] : undefined,
          options: last ? [o("lessons", "Another lesson"), BACK] : [o(`lessons:${a}:${i + 1}`, "Go on"), o("lessons", "Pick a different one")],
        };
      }

      case "tools": {
        if (!a) {
          return {
            messages: ["What do you need most right now?"],
            options: [o("tools:urge", "Help with an urge"), o("tools:words", "To get things out of my head"), o("tools:calm", "To calm down"), o("tools:build", "To build something good")],
          };
        }
        const map: Record<string, { say: string; links: { href: string; label: string }[] }> = {
          urge: { say: "These two are made for that moment.", links: [{ href: "/support/wave", label: "Ride the Wave" }, { href: "/support/boundaries", label: "Boundary tracker" }] },
          words: { say: "Writing it down helps your mind stop holding it all at once.", links: [{ href: "/support/journal", label: "Private journal" }, { href: "/support/letters", label: "Unsent Post Office" }] },
          calm: { say: "Slow and quiet is the aim here.", links: [{ href: "/pause", label: "Emergency Pause" }, { href: "/support/night", label: "Night Comfort" }] },
          build: { say: "Small, real-world things you can watch grow.", links: [{ href: "/support/garden", label: "Little Garden" }, { href: "/support/universe", label: "Your Universe" }] },
        };
        const m = map[a];
        if (!m) return node("tools", ctx);
        return { messages: [m.say], links: m.links, options: [o("tools", "Show me other tools"), BACK] };
      }

      case "how": {
        const steps = [
          "Patchup is a 30-day journey for the weeks after a breakup. You go at your own pace. Missing a day never resets anything.",
          "Each day takes about ten minutes: a check-in, a short idea, a small game or exercise, one real-world step, and an optional reflection. Hard day? There's a one-minute version.",
          `The first ${3} days and every tool for hard moments are free. The rest of the journey is a one-time unlock, with no subscription.`,
          "Your journal and letters are encrypted and private. I'm a scripted guide, so I don't read or keep anything you write.",
        ];
        const i = Number(a ?? 0);
        const last = i >= steps.length - 1;
        return { messages: [steps[i]], options: last ? [o("today", "Walk me through today's lesson"), BACK] : [o(`how:${i + 1}`, "Go on"), BACK] };
      }
    }
    return node("menu", ctx);
  }

  return {
    async start(ctx) {
      const hi = ctx.name ? `Hi ${ctx.name}.` : "Hi.";
      const where = ctx.completedCount > 0 ? `You've explored ${ctx.completedCount} of 30 days so far.` : "You're at the start of the journey.";
      return {
        messages: [`${hi} I'm your Patchup guide. ${where}`, "I can walk you through today's lesson, help in a hard moment, or teach you something short. What would help?"],
        options: MENU,
      };
    },
    async reply(ctx, input) {
      if (input.optionId) return node(input.optionId, ctx);
      const text = (input.text ?? "").trim();
      const hit = KEYWORDS.find(([re]) => re.test(text));
      if (hit) return node(hit[1], ctx);
      return {
        messages: ["Thank you for sharing that. I'm a simple scripted guide, so I can't really understand typed messages yet.", "If you want to get it out of your head, your private journal is a good place. Or pick one of these."],
        links: [{ href: "/support/journal", label: "Open your journal" }],
        options: MENU,
      };
    },
  };
}
