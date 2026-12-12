import "server-only";
import type { CardSortDeck, ScenarioSet } from "./types";

/* -------------------------------------------------------------------------- */
/*  Fact or Fear?  (inspired by CBT thought records — our own adaptation)     */
/* -------------------------------------------------------------------------- */
export const factOrFear: CardSortDeck = {
  id: "fact-or-fear",
  title: "Fact or Fear?",
  instructions:
    "Place each thought where it fits best. Some thoughts can belong in more than one place, and that's fine. This isn't a test.",
  bins: [
    { id: "observation", label: "Observation", hint: "Something that happened" },
    { id: "feeling", label: "Feeling", hint: "An emotion you're having" },
    { id: "assumption", label: "Assumption", hint: "A guess about now" },
    { id: "prediction", label: "Prediction", hint: "A guess about the future" },
  ],
  cards: [
    { id: "f1", text: "My relationship ended.", accepted: ["observation"], explanation: "This is something that happened. It can be painful and still be simply true." },
    { id: "f2", text: "I miss talking to them.", accepted: ["feeling"], explanation: "Missing someone is a feeling, not a mistake. It tells you something mattered." },
    { id: "f3", text: "Nobody will ever love me again.", accepted: ["prediction"], explanation: "This is a prediction about the future. Pain often speaks in 'never' and 'always'. Nobody can know this." },
    { id: "f4", text: "They must be happier without me.", accepted: ["assumption"], explanation: "This is a guess about someone else's inner life. You can't see it, and social media rarely shows it." },
    { id: "f5", text: "I feel embarrassed about how it ended.", accepted: ["feeling"], explanation: "Embarrassment is a feeling. It's common after a breakup and usually fades with time and distance." },
    { id: "f6", text: "They haven't replied to my message.", accepted: ["observation"], explanation: "This is what happened. The story we add next ('they hate me') is where assumptions creep in." },
    { id: "f7", text: "They've already forgotten about me.", accepted: ["assumption"], explanation: "An assumption. People process endings in different ways and on different timelines." },
    { id: "f8", text: "I'll feel like this forever.", accepted: ["prediction", "feeling"], explanation: "There's a real feeling underneath, and a prediction on top. Feelings shift, even when it doesn't seem possible." },
    { id: "f9", text: "I ruined everything.", accepted: ["assumption", "feeling"], explanation: "Usually a blend of guilt (a feeling) and an assumption that you alone caused it. Endings rarely have a single cause." },
    { id: "f10", text: "I'm lonely tonight.", accepted: ["feeling", "observation"], explanation: "Loneliness is a feeling, and noticing it tonight is an observation. Both are worth taking care of." },
  ],
  closing:
    "Thoughts aren't always facts. Noticing the difference doesn't make the pain disappear, but it can loosen the grip of the scariest stories.",
};

/* -------------------------------------------------------------------------- */
/*  What Can I Control?  (inspired by ACT / values-based action)              */
/* -------------------------------------------------------------------------- */
export const whatCanIControl: CardSortDeck = {
  id: "what-can-i-control",
  title: "What Can I Control?",
  instructions: "Sort each situation. Where something is partly yours, choose where most of the weight sits.",
  bins: [
    { id: "influence", label: "I can influence this" },
    { id: "outside", label: "Outside my direct control" },
  ],
  cards: [
    { id: "c1", text: "Whether my ex replies", accepted: ["outside"], explanation: "Their choices belong to them. Waiting on a reply can keep you stuck, so your energy may be better spent elsewhere." },
    { id: "c2", text: "Whether I check their profile", accepted: ["influence"], explanation: "Hard, especially late at night, but it's yours to shape: mute, hide, or put the phone in another room." },
    { id: "c3", text: "How I communicate a personal boundary", accepted: ["influence"], explanation: "You can choose your words, timing and tone. How it's received isn't fully up to you." },
    { id: "c4", text: "Someone else's feelings", accepted: ["outside"], explanation: "You can be kind and honest. You can't decide how anyone else feels." },
    { id: "c5", text: "What I choose to do today", accepted: ["influence"], explanation: "Even on a hard day, there's usually one small choice that's yours." },
    { id: "c6", text: "Whether they start seeing someone new", accepted: ["outside"], explanation: "Painful to imagine. Completely outside your control." },
    { id: "c7", text: "Who I spend this weekend with", accepted: ["influence"], explanation: "You can reach out, make a plan, or choose rest. Others may say no, but you can ask." },
    { id: "c8", text: "What our mutual friends think", accepted: ["outside", "influence"], explanation: "Mostly outside your control. You can influence a little by how you show up, but not their opinions." },
    { id: "c9", text: "How quickly I stop missing them", accepted: ["outside", "influence"], explanation: "Feelings don't follow schedules. You can't force the pace, but caring for yourself can help over time." },
    { id: "c10", text: "Whether I eat something and drink water", accepted: ["influence"], explanation: "Small, basic, and yours. Your body is carrying this too." },
  ],
  closing:
    "Letting go of what isn't yours can free up energy for what is. It isn't about not caring. It's about where your effort can actually land.",
};

/* -------------------------------------------------------------------------- */
/*  Responsibility sort (Day 11) — self-blame                                 */
/* -------------------------------------------------------------------------- */
export const blameSort: CardSortDeck = {
  id: "blame-sort",
  title: "Sort the weight",
  instructions:
    "Self-blame tends to pile everything onto one person. Sort these common thoughts to see what's really yours to carry.",
  bins: [
    { id: "own", label: "Mine to learn from", hint: "A real part I can grow from" },
    { id: "shared", label: "Shared or unclear", hint: "Two people, many factors" },
    { id: "assumption", label: "An assumption", hint: "Not supported by facts" },
  ],
  cards: [
    { id: "b1", text: "I sometimes shut down instead of saying what I needed.", accepted: ["own"], explanation: "That's an honest observation you can learn from, not a reason to punish yourself." },
    { id: "b2", text: "If I had been better, they would have stayed.", accepted: ["assumption"], explanation: "Relationships end for many reasons. Being 'better' wouldn't have promised a different ending." },
    { id: "b3", text: "We stopped making time for each other.", accepted: ["shared"], explanation: "Patterns like this usually involve both people and their circumstances." },
    { id: "b4", text: "It's all my fault.", accepted: ["assumption"], explanation: "'All' is rarely accurate. Taking some responsibility doesn't mean taking all of it." },
    { id: "b5", text: "We wanted different things for the future.", accepted: ["shared"], explanation: "Different directions isn't anyone's failure. It's information." },
    { id: "b6", text: "I said something hurtful during our last argument.", accepted: ["own"], explanation: "You can own this, and choose how you'd like to handle conflict next time." },
    { id: "b7", text: "I'm too much for anyone to love.", accepted: ["assumption"], explanation: "This is a painful belief, not a fact. Many people find it softens with time and support." },
    { id: "b8", text: "The timing was never right.", accepted: ["shared"], explanation: "Circumstances shape relationships as much as people do." },
  ],
  closing:
    "Owning your part with kindness is different from carrying the whole weight. You're allowed to learn without punishing yourself.",
};

/* -------------------------------------------------------------------------- */
/*  Healthy love card sort (Day 22) — open-ended values exercise             */
/* -------------------------------------------------------------------------- */
export const healthyLove: CardSortDeck = {
  id: "healthy-love",
  title: "What healthy love means to me",
  instructions:
    "There are no right answers here. Sort these qualities by how much they matter to you in any future relationship, romantic or not.",
  bins: [
    { id: "essential", label: "Essential to me" },
    { id: "nice", label: "Nice to have" },
    { id: "not-me", label: "Not important to me" },
  ],
  openEnded: true,
  cards: [
    { id: "h1", text: "Feeling safe to disagree", accepted: [], explanation: "" },
    { id: "h2", text: "Keeping my own friendships", accepted: [], explanation: "" },
    { id: "h3", text: "Shared sense of humour", accepted: [], explanation: "" },
    { id: "h4", text: "Being supported in my goals", accepted: [], explanation: "" },
    { id: "h5", text: "Honest communication, even when it's hard", accepted: [], explanation: "" },
    { id: "h6", text: "Time alone without guilt", accepted: [], explanation: "" },
    { id: "h7", text: "Consistency: words matching actions", accepted: [], explanation: "" },
    { id: "h8", text: "Affection and physical closeness", accepted: [], explanation: "" },
    { id: "h9", text: "Shared values about money", accepted: [], explanation: "" },
    { id: "h10", text: "Repairing after conflict", accepted: [], explanation: "" },
    { id: "h11", text: "Similar plans for the future", accepted: [], explanation: "" },
    { id: "h12", text: "Respect for my boundaries", accepted: [], explanation: "" },
  ],
  closing:
    "Your 'essential' pile is worth keeping. It's a quiet compass for future choices, and a reminder of how you deserve to be treated.",
};

/* -------------------------------------------------------------------------- */
/*  Choose Your Next Step scenario sets                                       */
/* -------------------------------------------------------------------------- */
export const remindersSet: ScenarioSet = {
  id: "reminders",
  title: "Choose Your Next Step",
  intro:
    "These are common moments after a breakup. Explore different responses. There isn't one right answer for every relationship, only choices with different costs.",
  scenarios: [
    {
      id: "r1",
      title: "A message arrives",
      situation: "It's 10:40pm. Your ex sends: \"hey, hope you're doing ok.\"",
      feeling: "Hope, confusion, and a rush to respond.",
      choices: [
        { id: "a", label: "Reply right away", outcome: "You might feel relief for a moment. It may also restart a loop of waiting for their next message.", lens: "understandable-cost" },
        { id: "b", label: "Wait until tomorrow, then decide", outcome: "Space lets the wave pass. In daylight you can choose based on your boundary, not the urge.", lens: "often-helpful" },
        { id: "c", label: "Write the reply as an unsent letter first", outcome: "You get the words out without sending them. Often the urgency drops once it's written down.", lens: "often-helpful" },
        { id: "d", label: "Reply briefly if you share practical responsibilities", outcome: "If you co-parent or share a lease, a short, kind, factual reply can keep things calm.", lens: "depends" },
      ],
      takeaway: "You don't owe anyone an instant reply. A pause is a choice too.",
    },
    {
      id: "r2",
      title: "An unexpected update",
      situation: "You open Instagram and see your ex at a party, smiling with people you don't know.",
      feeling: "A drop in your stomach. Comparison. 'They're fine and I'm not.'",
      choices: [
        { id: "a", label: "Look through every photo and comment", outcome: "Usually feeds more questions than answers, and the feeling tends to grow.", lens: "understandable-cost" },
        { id: "b", label: "Close the app and name the feeling", outcome: "Naming it ('that hurt') can take a little of its power. A photo shows one moment, not their whole inner life.", lens: "often-helpful" },
        { id: "c", label: "Mute or hide their account", outcome: "This removes future surprises. It isn't petty. It's protecting your attention.", lens: "often-helpful" },
      ],
      takeaway: "Social media shows highlights, not healing. Protecting your feed is self-care, not weakness.",
    },
    {
      id: "r3",
      title: "A mutual friend",
      situation: "At dinner, a friend says: \"Did you hear what your ex has been up to?\"",
      feeling: "Curiosity pulling against wanting to protect yourself.",
      choices: [
        { id: "a", label: "Ask for every detail", outcome: "You might get answers, and probably more to ruminate on later tonight.", lens: "understandable-cost" },
        { id: "b", label: "\"I'd rather not hear updates for now, thanks.\"", outcome: "Most friends respect a clear, kind boundary, and they may feel relieved to know what helps.", lens: "often-helpful" },
        { id: "c", label: "Change the subject", outcome: "Works in the moment. If it keeps happening, a direct word may help more.", lens: "depends" },
      ],
      takeaway: "You're allowed to tell people what you do and don't want to hear right now.",
    },
    {
      id: "r4",
      title: "An anniversary",
      situation: "Your phone shows a photo memory from exactly a year ago, from a trip you took together.",
      feeling: "Tenderness and grief at once.",
      choices: [
        { id: "a", label: "Let yourself feel it for a few minutes", outcome: "Allowing grief rather than fighting it often helps it pass more naturally.", lens: "often-helpful" },
        { id: "b", label: "Plan something kind for yourself on the day", outcome: "Giving the date a new meaning can make it feel less like a trap.", lens: "often-helpful" },
        { id: "c", label: "Send them the photo", outcome: "It may feel connecting. It may also reopen things you're trying to heal.", lens: "understandable-cost" },
      ],
      takeaway: "Memories can be honoured without being acted on.",
    },
    {
      id: "r5",
      title: "The urge to reconnect",
      situation: "You've had a long week. You think: \"Maybe if I just talk to them, I'll feel better.\"",
      feeling: "Loneliness wearing the mask of hope.",
      choices: [
        { id: "a", label: "Text them", outcome: "Might bring brief comfort, or a reply that hurts. Either way, the loneliness underneath often remains.", lens: "understandable-cost" },
        { id: "b", label: "Use Ride the Wave first", outcome: "Urges often rise, peak and fall. Riding it out gives you back the choice.", lens: "often-helpful" },
        { id: "c", label: "Message a friend instead", outcome: "Meets the need for connection without reopening the wound.", lens: "often-helpful" },
      ],
      takeaway: "Ask what you actually need: connection, comfort, closure? There may be other ways to meet it.",
    },
  ],
};

export const boundariesSet: ScenarioSet = {
  id: "boundaries",
  title: "Boundary conversations",
  intro:
    "Boundaries are about what you will do, not controlling what others do. Practise a few conversations and notice which words feel right for you.",
  scenarios: [
    {
      id: "b1",
      title: "\"Can we still be friends?\"",
      situation: "Your ex suggests staying close friends right away.",
      feeling: "Not wanting to lose them, not sure you can handle it.",
      choices: [
        { id: "a", label: "\"I need some space first. I'll reach out if that changes.\"", outcome: "Clear, kind and honest. It protects your healing without closing every door forever.", lens: "often-helpful" },
        { id: "b", label: "Agree, even though you're unsure", outcome: "Might keep the peace now, but staying close while hurting often slows healing.", lens: "understandable-cost" },
        { id: "c", label: "Don't answer", outcome: "Sometimes silence is the right boundary, especially if contact hasn't felt safe.", lens: "depends" },
      ],
      takeaway: "\"Not right now\" is a complete answer.",
    },
    {
      id: "b2",
      title: "Shared responsibilities",
      situation: "You share a lease (or a child, or a pet). Your ex starts talking about the relationship during a logistics call.",
      feeling: "Pulled back into old conversations.",
      choices: [
        { id: "a", label: "\"I want to keep this to the practical stuff. Can we stick to the plan for Saturday?\"", outcome: "A gentle redirect keeps necessary contact workable.", lens: "often-helpful" },
        { id: "b", label: "Get into it again", outcome: "Can lead to the same painful conversation, without resolution.", lens: "understandable-cost" },
        { id: "c", label: "Move logistics to text or email only", outcome: "Writing can make it easier to stay factual and calm.", lens: "often-helpful" },
      ],
      takeaway: "Limited contact can still have limits. You decide the topics.",
    },
    {
      id: "b3",
      title: "A friend wants details",
      situation: "A coworker keeps asking what happened and why you broke up.",
      feeling: "Exposed. You don't want to keep explaining.",
      choices: [
        { id: "a", label: "\"It's still fresh, I'd rather not get into it. Thanks for asking though.\"", outcome: "Polite and firm. Most people will take the hint.", lens: "often-helpful" },
        { id: "b", label: "Tell the whole story again", outcome: "Sometimes talking helps, but retelling to people you're not close to can drain you.", lens: "depends" },
      ],
      takeaway: "You choose who gets your story.",
    },
    {
      id: "b4",
      title: "If you feel unsafe",
      situation: "Your ex keeps showing up uninvited and gets angry when you say no.",
      feeling: "Anxious and on edge.",
      choices: [
        { id: "a", label: "Tell someone you trust and make a safety plan", outcome: "You don't have to handle this alone. Support services can help you plan safely.", lens: "often-helpful" },
        { id: "b", label: "Try to manage it quietly by yourself", outcome: "Very understandable, but repeated unwanted contact can escalate. Getting support matters.", lens: "understandable-cost" },
      ],
      takeaway:
        "If you're ever in danger, call 911. The National Domestic Violence Hotline (1-800-799-7233, or text START to 88788) offers confidential help in the US.",
    },
  ],
};

export const copingPlanSet: ScenarioSet = {
  id: "coping-plan",
  title: "When memories return",
  intro:
    "Memories often arrive without warning. Try out responses to a few common ambushes and find what tends to help you.",
  scenarios: [
    {
      id: "m1",
      title: "Their song",
      situation: "You're in a grocery store and 'your song' starts playing.",
      feeling: "A wave of sadness right in the cereal aisle.",
      choices: [
        { id: "a", label: "Notice five things you can see", outcome: "Grounding brings you back into your body and the present moment.", lens: "often-helpful" },
        { id: "b", label: "Leave everything and go home", outcome: "Sometimes you need to. Next time, a few slow breaths may let you stay.", lens: "depends" },
        { id: "c", label: "Replay the whole relationship in your head", outcome: "Understandable, but often deepens the wave.", lens: "understandable-cost" },
      ],
      takeaway: "Memories aren't emergencies, even when they feel like one.",
    },
    {
      id: "m2",
      title: "Something they left",
      situation: "You find their hoodie at the back of your closet.",
      feeling: "Longing, and a small urge to put it on.",
      choices: [
        { id: "a", label: "Put it in a box for later", outcome: "You don't have to decide its fate today. Out of sight helps.", lens: "often-helpful" },
        { id: "b", label: "Message them about returning it", outcome: "If it's important, maybe. Notice whether the hoodie is the real reason.", lens: "depends" },
        { id: "c", label: "Wear it to sleep", outcome: "Comforting in the moment, but it may keep the wound open.", lens: "understandable-cost" },
      ],
      takeaway: "Objects can wait. You can decide later what to keep.",
    },
    {
      id: "m3",
      title: "A familiar street",
      situation: "Your drive home passes the restaurant where you had your first date.",
      feeling: "Heaviness every evening.",
      choices: [
        { id: "a", label: "Take a different route for a while", outcome: "Avoidance isn't forever, but a short break from daily triggers can help.", lens: "often-helpful" },
        { id: "b", label: "Play a podcast you love on that stretch", outcome: "Pairing the place with something new can slowly change how it feels.", lens: "often-helpful" },
      ],
      takeaway: "Small adjustments to your environment are valid coping tools.",
    },
  ],
};

export const setbackSet: ScenarioSet = {
  id: "setback",
  title: "After unwanted contact",
  intro:
    "Setbacks are part of most recoveries. What matters is what you do next, not that it happened.",
  scenarios: [
    {
      id: "s1",
      title: "The 1am text",
      situation: "Late last night, you texted your ex. You wake up with a knot of regret.",
      feeling: "Shame. 'I've undone everything.'",
      choices: [
        { id: "a", label: "Log it and reflect on what you needed", outcome: "Understanding the trigger is useful. Your progress didn't vanish. You're still here, still learning.", lens: "often-helpful" },
        { id: "b", label: "Send another text to explain", outcome: "Usually extends the loop. You can let it sit.", lens: "understandable-cost" },
        { id: "c", label: "Talk to a friend about it", outcome: "Saying it out loud can shrink the shame.", lens: "often-helpful" },
      ],
      takeaway: "One message doesn't erase your effort. Patchup never resets your progress, and neither should you.",
    },
    {
      id: "s2",
      title: "They replied",
      situation: "Your ex replies warmly and suggests meeting for coffee.",
      feeling: "Hope, and a quiet alarm bell.",
      choices: [
        { id: "a", label: "Take a day before answering", outcome: "Gives you time to check in with your boundary and what you really want.", lens: "often-helpful" },
        { id: "b", label: "Say yes immediately", outcome: "Might feel good now. Ask yourself what you're hoping happens, and what you'd do if it doesn't.", lens: "depends" },
        { id: "c", label: "Revisit your Day 18 boundary notes", outcome: "Your past self thought about this when calmer. Their notes can guide you.", lens: "often-helpful" },
      ],
      takeaway: "You can respond from your values rather than from the wave.",
    },
    {
      id: "s3",
      title: "An hour on their profile",
      situation: "You meant to check once. An hour later you're 40 weeks deep in their tagged photos.",
      feeling: "Drained and annoyed with yourself.",
      choices: [
        { id: "a", label: "Put the phone down and drink some water", outcome: "A small physical reset can break the spell.", lens: "often-helpful" },
        { id: "b", label: "Block or mute them now", outcome: "Making it harder next time is a gift to future you.", lens: "often-helpful" },
        { id: "c", label: "Criticise yourself for it", outcome: "Self-criticism tends to increase the urge to soothe, often by checking again.", lens: "understandable-cost" },
      ],
      takeaway: "Treat a setback like a stumble, not a fall back to the start.",
    },
  ],
};

export const waveTriggers = [
  "You hear their name in conversation",
  "You see a couple that reminds you of the two of you",
  "It's Sunday evening, your old ritual time",
  "You get good news and want to tell them first",
  "You smell their perfume or cologne on someone",
  "You can't sleep and your phone is right there",
];

export const compassionFragments = {
  openers: [
    "Of course this hurts.",
    "It makes sense that you feel this way.",
    "You're going through something really hard.",
    "Anyone in your place would struggle.",
  ],
  commonHumanity: [
    "Heartbreak is one of the most human experiences there is.",
    "So many people have felt exactly this.",
    "You're not the only one who has missed someone this much.",
  ],
  kindness: [
    "You deserve the same care you'd give a friend.",
    "You're allowed to take this one hour at a time.",
    "You don't have to have it all figured out.",
    "Rest is not giving up.",
  ],
  encouragement: [
    "You've made it through hard days before.",
    "Small steps still count.",
    "I'm on your side.",
    "You're learning to choose yourself.",
  ],
};
