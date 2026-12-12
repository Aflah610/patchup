/** Free, public support content: Emergency Pause flows and crisis resources. */

// Not shown in the UI since 2026-12-12 (owner decision). Kept so it can be restored; see docs/LAUNCH_BLOCKERS.md 7b.
export const crisisResources = [
  {
    id: "988",
    name: "988 Suicide & Crisis Lifeline",
    detail: "Call or text 988, or chat at 988lifeline.org. Free, confidential, 24/7 in the US.",
    actions: [
      { label: "Call 988", href: "tel:988" },
      { label: "Text 988", href: "sms:988" },
    ],
  },
  {
    id: "911",
    name: "Emergency services",
    detail: "If you or someone else is in immediate danger, call 911.",
    actions: [{ label: "Call 911", href: "tel:911" }],
  },
  {
    id: "dv",
    name: "National Domestic Violence Hotline",
    detail: "If a relationship feels unsafe or controlling. Call 1-800-799-7233 or text START to 88788.",
    actions: [
      { label: "Call hotline", href: "tel:18007997233" },
      { label: "Text START", href: "sms:88788?&body=START" },
    ],
  },
  {
    id: "crisis-text",
    name: "Crisis Text Line",
    detail: "Text HOME to 741741 to reach a trained crisis counselor.",
    actions: [{ label: "Text HOME", href: "sms:741741?&body=HOME" }],
  },
] as const;

export const safetyNote =
  "Patchup is a self-help tool, not a medical or emergency service, and it can't respond to crises. If you're thinking about harming yourself or feel unsafe, please contact 988 or 911 now.";

export type PauseStruggle = {
  id: string;
  label: string;
  acknowledge: string;
  grounding: "breath" | "senses" | "wave";
  needs: string[];
  nextSteps: string[];
};

export const pauseStruggles: PauseStruggle[] = [
  {
    id: "text",
    label: "I want to text them",
    acknowledge: "The pull to reach out can feel urgent, like you need to do it right now. That urgency is real, and it tends to pass.",
    grounding: "wave",
    needs: ["Comfort", "To be heard", "Closure", "Distraction", "Not sure"],
    nextSteps: ["Write it as an unsent letter instead", "Wait 20 minutes, then decide", "Text a friend instead", "Move your phone to another room"],
  },
  {
    id: "miss",
    label: "I miss them",
    acknowledge: "Missing someone you were close to is one of the most human feelings there is. It doesn't mean you made the wrong choice.",
    grounding: "breath",
    needs: ["Comfort", "Connection", "To feel less alone", "Rest"],
    nextSteps: ["Wrap up in something warm", "Call or message someone you trust", "Write what you miss in your journal", "Listen to a calming track in Night Comfort"],
  },
  {
    id: "checking",
    label: "I keep checking their profile",
    acknowledge: "Checking can feel like it'll bring relief, but it often leaves us feeling worse. Noticing it is already a step.",
    grounding: "senses",
    needs: ["Certainty", "Distraction", "Calm", "Not sure"],
    nextSteps: ["Close the app now", "Mute or hide their account", "Do something with your hands for 5 minutes", "Log an urge in your boundary tracker"],
  },
  {
    id: "overthinking",
    label: "I'm overthinking",
    acknowledge: "Your mind is trying to solve something that may not have a clear answer. That's exhausting.",
    grounding: "breath",
    needs: ["Quiet", "Clarity", "Rest", "To write it down"],
    nextSteps: ["Park the thoughts in a quick note", "Try Thought Detective", "Go for a short walk", "Set a 10-minute 'worry time' for tomorrow"],
  },
  {
    id: "lonely",
    label: "I feel lonely tonight",
    acknowledge: "Evenings can be the hardest time. Loneliness is painful, and it's something many people feel after a breakup.",
    grounding: "breath",
    needs: ["Connection", "Comfort", "Company", "Sleep"],
    nextSteps: ["Message one friend, even just 'hey'", "Put on a familiar show or podcast", "Open Night Comfort", "Make a warm drink"],
  },
  {
    id: "rejected",
    label: "I feel rejected",
    acknowledge: "Rejection can hurt in a way that feels physical. It doesn't define your worth, even when it feels that way.",
    grounding: "senses",
    needs: ["Reassurance", "Kindness", "To be heard"],
    nextSteps: ["Read your compassion message", "Write three things you value about yourself", "Talk to someone who knows you well"],
  },
  {
    id: "angry",
    label: "I'm angry",
    acknowledge: "Anger often protects something hurt underneath. It's allowed to be here. Let's make sure it doesn't make choices for you.",
    grounding: "wave",
    needs: ["Release", "To be heard", "Space"],
    nextSteps: ["Move your body: a brisk walk or shaking out your arms", "Write an unsent letter, all of it", "Wait before sending anything", "Splash cold water on your face"],
  },
  {
    id: "overwhelmed",
    label: "I feel emotionally overwhelmed",
    acknowledge: "When everything feels like too much, the only job right now is to get through the next few minutes. You don't have to fix anything.",
    grounding: "breath",
    needs: ["Calm", "Safety", "Someone to talk to", "Rest"],
    nextSteps: ["Keep breathing slowly for two more minutes", "Hold something cold", "Reach out to someone you trust", "Talk to someone you trust in person"],
  },
];

export const helpfulAlternatives = [
  "Write an unsent message",
  "Contact a trusted friend",
  "Take a short break",
  "Do something meaningful for 10 minutes",
];
