// The numbers of the game and the rules that change them. No drawing here, so it can be tested.

/** A kid's mood, from 4 (glad) to 0 (crying). */
export const MOODS = ["Gråter", "Lei seg", "Sur", "Grei", "Glad"] as const;
export const GLAD = MOODS.length - 1;

export interface Stats {
  kroner: number;
  sjeler: number;
  /** Days left to live. The clock runs one day a second. */
  dager: number;
  /** 0 to 100. Full: the police take you. */
  mistanke: number;
  /** How many kids you have made cry, in all. */
  grat: number;
}

export const START: Stats = { kroner: 10, sjeler: 0, dager: 365, mistanke: 0, grat: 0 };

/** Days the devil gives for each soul. */
export const DAYS_PER_SOUL = 45;
/** Souls needed to reach each stage (index = stage - 1). */
export const STAGES = [
  { navn: "Gata", sjeler: 0, opens: "" },
  { navn: "Nabolaget", sjeler: 5, opens: "Skoledøra, Kevin på kontoret og bussen til lekeplassen er åpne." },
  { navn: "Byen", sjeler: 12, opens: "Reklamebyrået, Vanessa og bussen til kjøpesenteret er åpne." },
  { navn: "Landet", sjeler: 20, opens: "Bussen går nå helt til svømmehallen." },
  { navn: "Toppen", sjeler: 30, opens: "Djevelen vil snakke med deg." },
];

export function lowerMood(mood: number, by: number): number {
  return Math.max(0, Math.min(GLAD, mood - by));
}

/** A kid has cried: kroner from their pockets, one soul, and more life. */
export function kidCried(s: Stats, kroner: number): Stats {
  return { ...s, kroner: s.kroner + kroner, sjeler: s.sjeler + 1, dager: s.dager + DAYS_PER_SOUL, grat: s.grat + 1 };
}

export function addSoul(s: Stats): Stats {
  return { ...s, sjeler: s.sjeler + 1, dager: s.dager + DAYS_PER_SOUL };
}

export function addSuspicion(s: Stats, by: number): Stats {
  return { ...s, mistanke: Math.max(0, Math.min(100, s.mistanke + by)) };
}

/** The clock: one day a second. */
export function passTime(s: Stats, seconds: number): Stats {
  return { ...s, dager: Math.max(0, s.dager - seconds) };
}

/** The police took you: half the money and 60 days gone, suspicion down to 30. */
export function caught(s: Stats): Stats {
  return { ...s, kroner: Math.floor(s.kroner / 2), dager: Math.max(0, s.dager - 60), mistanke: 30 };
}

export function stage(sjeler: number): number {
  let n = 1;
  STAGES.forEach((st, i) => {
    if (sjeler >= st.sjeler) n = i + 1;
  });
  return n;
}

export function formatLifetime(days: number): string {
  const d = Math.ceil(days);
  if (d < 60) return `${d} dager`;
  const years = Math.floor(d / 365);
  const months = Math.min(11, Math.floor((d % 365) / 30));
  if (years === 0) return `${months} mnd`;
  return `${years} år ${months} mnd`;
}
