/**
 * Public outline of the 30-day journey: titles and themes only.
 * Full session content (days 4-30) lives in server-only modules and is served
 * through the entitlement-checked API.
 */
export const CONTENT_VERSION = "2026.12.2";

export const stages = [
  { week: 1, name: "Finding stability", blurb: "Getting through the hardest days, one steady moment at a time.", tone: "rose" },
  { week: 2, name: "Understanding the pain", blurb: "Making sense of the thoughts and urges that keep returning.", tone: "lavender" },
  { week: 3, name: "Reconnecting with yourself", blurb: "Remembering who you are outside the relationship.", tone: "sage" },
  { week: 4, name: "Building the next chapter", blurb: "Shaping a life that feels like yours.", tone: "champagne" },
] as const;

export type StageTone = (typeof stages)[number]["tone"];

export interface DayOutline {
  day: number;
  week: 1 | 2 | 3 | 4;
  title: string;
  activityLabel: string;
  minutes: number;
}

export const outline: DayOutline[] = [
  { day: 1, week: 1, title: "Getting through today", activityLabel: "Name what you feel and need", minutes: 8 },
  { day: 2, week: 1, title: "Understanding the urge", activityLabel: "Map an urge", minutes: 9 },
  { day: 3, week: 1, title: "When emotions feel too big", activityLabel: "Ride the Wave", minutes: 8 },
  { day: 4, week: 1, title: "Separating thoughts from facts", activityLabel: "Fact or Fear?", minutes: 10 },
  { day: 5, week: 1, title: "Making space for grief", activityLabel: "The Unsent Post Office", minutes: 9 },
  { day: 6, week: 1, title: "Reducing digital triggers", activityLabel: "Digital boundary challenge", minutes: 9 },
  { day: 7, week: 1, title: "My first week", activityLabel: "Little Garden", minutes: 8 },
  { day: 8, week: 2, title: "Thoughts that keep returning", activityLabel: "Thought Detective", minutes: 11 },
  { day: 9, week: 2, title: "Missing someone without acting", activityLabel: "Ride the Wave: triggers", minutes: 9 },
  { day: 10, week: 2, title: "Learning self-compassion", activityLabel: "Build a kind message", minutes: 9 },
  { day: 11, week: 2, title: "When you blame yourself", activityLabel: "Sort responsibility", minutes: 10 },
  { day: 12, week: 2, title: "Understanding my triggers", activityLabel: "Choose Your Next Step", minutes: 10 },
  { day: 13, week: 2, title: "The closure I may not get", activityLabel: "What Can I Control?", minutes: 9 },
  { day: 14, week: 2, title: "A plan for setbacks", activityLabel: "Choose Your Next Step", minutes: 10 },
  { day: 15, week: 3, title: "Who am I outside this relationship?", activityLabel: "Rebuild Your Universe", minutes: 11 },
  { day: 16, week: 3, title: "What matters to me?", activityLabel: "Connect your values", minutes: 10 },
  { day: 17, week: 3, title: "Rebuilding my routine", activityLabel: "A Room of My Own", minutes: 11 },
  { day: 18, week: 3, title: "Creating healthy boundaries", activityLabel: "Boundary conversations", minutes: 10 },
  { day: 19, week: 3, title: "Reconnecting with people", activityLabel: "Reconnection challenge", minutes: 9 },
  { day: 20, week: 3, title: "Rediscovering enjoyment", activityLabel: "Little Garden", minutes: 9 },
  { day: 21, week: 3, title: "Building trust in myself", activityLabel: "A Room of My Own", minutes: 9 },
  { day: 22, week: 4, title: "What healthy love means to me", activityLabel: "Values card sort", minutes: 10 },
  { day: 23, week: 4, title: "The things I cannot control", activityLabel: "What Can I Control?", minutes: 9 },
  { day: 24, week: 4, title: "When memories return", activityLabel: "Coping-plan scenarios", minutes: 10 },
  { day: 25, week: 4, title: "Building a life I enjoy", activityLabel: "Garden activity planner", minutes: 10 },
  { day: 26, week: 4, title: "Looking toward the future", activityLabel: "Rebuild Your Universe", minutes: 11 },
  { day: 27, week: 4, title: "Letting go at my own pace", activityLabel: "The Unsent Post Office", minutes: 12 },
  { day: 28, week: 4, title: "Preparing for difficult days", activityLabel: "Choose Your Next Step", minutes: 10 },
  { day: 29, week: 4, title: "Recognising my growth", activityLabel: "Milestone reflection", minutes: 8 },
  { day: 30, week: 4, title: "My next chapter", activityLabel: "Build your continuation plan", minutes: 12 },
];

export function isFreeDay(day: number, freeDays = 3) {
  return day >= 1 && day <= freeDays;
}
