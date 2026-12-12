export type SortBin = { id: string; label: string; hint?: string };

export type SortCard = {
  id: string;
  text: string;
  /** Bins considered reasonable. Empty = open-ended (no evaluation). */
  accepted: string[];
  explanation: string;
};

export type CardSortDeck = {
  id: string;
  title: string;
  instructions: string;
  bins: SortBin[];
  cards: SortCard[];
  openEnded?: boolean;
  closing: string;
};

export type ScenarioChoice = {
  id: string;
  label: string;
  /** What might happen. Written as possibilities, never verdicts. */
  outcome: string;
  /** Soft framing tag shown with the outcome. */
  lens: "often-helpful" | "understandable-cost" | "depends";
};

export type Scenario = {
  id: string;
  title: string;
  situation: string;
  feeling: string;
  choices: ScenarioChoice[];
  takeaway: string;
};

export type ScenarioSet = { id: string; title: string; intro: string; scenarios: Scenario[] };

export type Activity =
  | { kind: "feelings-need" }
  | { kind: "urge-map" }
  | { kind: "ride-the-wave"; triggers?: string[] }
  | { kind: "card-sort"; deck: CardSortDeck }
  | { kind: "thought-detective" }
  | { kind: "digital-boundary" }
  | { kind: "garden"; mode: "plant" | "grow" | "plan" }
  | { kind: "milestone"; week: 1 | 2 | 3; withToolSelection?: boolean }
  | { kind: "compassion-builder" }
  | { kind: "next-step"; set: ScenarioSet }
  | { kind: "post-office"; mode: "unsent" | "future-self" }
  | { kind: "universe"; mode: "identity" | "values" | "complete" }
  | { kind: "room" }
  | { kind: "social-reconnect" }
  | { kind: "defusion" }
  | { kind: "toolkit" };

export type ActivityKind = Activity["kind"];

export interface JourneyDay {
  day: number;
  week: 1 | 2 | 3 | 4;
  title: string;
  checkInPrompt: string;
  learn: {
    heading: string;
    body: string[];
    /** Established approach this draws on. */
    basedOn: string;
  };
  activity: Activity & { intro: string };
  realWorld: { title: string; body: string; options?: string[] };
  reflection: { prompts: string[] };
  oneMinute: { title: string; steps: string[] };
  completion: string;
}
