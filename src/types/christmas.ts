export type IntroPhase =
  | "loading"
  | "silence"
  | "dark"
  | "bell"
  | "forming"
  | "merry"
  | "done";

export type MoodId = "amour" | "famille" | "partage" | "espoir";

export interface Wish {
  id: string;
  name: string;
  message: string;
  createdAt: number;
}

export interface CountdownValue {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  arrived: boolean;
}

/** Zone de l'écran (en fractions 0..1) dans laquelle le sapin doit tenir en entier. */
export interface TreeZone {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/** Quantités et effets adaptés à la puissance de l'appareil. */
export interface Quality {
  level: "high" | "low";
  needles: number;
  sprigSpacing: number;
  galaxy: number;
  stars: number;
  dust: number;
  bulbs: number;
  rings: number;
  sparks: number;
  bloom: boolean;
  maxDpr: number;
}
