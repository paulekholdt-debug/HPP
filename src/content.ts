// What is in the game: the kids, the adults, the pranks, the glimpses of the future, the devil's jobs.
// Add a prank or a kid here; the rest of the game picks it up.
import type { Dir } from "./draw";
import type { IconName } from "./icons";
import type { SfxName } from "./sfx";

/** Where each person starts on the character sheet (urban.png): 3 rows x 4 directions. */
export const SPRITES = {
  boy: 23,
  girl: 104,
  erling: 185,
  janitor: 266,
  bald: 347,
  girl2: 428,
};

export type Prop = "kritt" | "is" | "ballong" | "fotball";
export type Item = "nal";

export interface PrankDef {
  label: string;
  /** How many steps the mood goes down. */
  dmg: number;
  text: string;
  needs?: Item;
  /** Kroner you take. */
  kr?: number;
  /** The kid's thing (chalk drawing, ice cream, balloon, ball) is gone afterwards. */
  takesProp?: boolean;
  /** The sound it makes. */
  sound?: SfxName;
  /** The picture on its card. */
  icon: IconName;
}

export const PRANKS: Record<Prop, PrankDef[]> = {
  kritt: [
    { label: "Bøtte med vann", icon: "vann", sound: "splash", takesProp: true, dmg: 2, text: "Regnbuen renner ned i sluket." },
    { label: "Stjel krittet", icon: "kritt", takesProp: true, dmg: 1, kr: 1, text: "Du putter krittet i lomma. Hun ser seg rundt." },
    { label: "«Den tegningen er stygg»", icon: "snakk", dmg: 1, text: "Hun ser på regnbuen. Så på deg. Leppa skjelver." },
  ],
  is: [
    { label: "Mat måkene", icon: "maake", sound: "gulls", takesProp: true, dmg: 2, text: "Ti måker stuper ned. Isen er borte på to sekunder." },
    { label: "Slikk på isen hans", icon: "is", dmg: 2, text: "Du tar en stor slikk. Han vil ikke ha den mer." },
    { label: "«Isbilen er lagt ned»", icon: "snakk", dmg: 1, text: "Han ser på isen sin som om det er den siste i verden." },
  ],
  ballong: [
    { label: "Nål på stang", icon: "nal", sound: "pop", takesProp: true, dmg: 3, needs: "nal", text: "PANG. Hun står igjen med en snor." },
    { label: "Klipp snora", icon: "saks", takesProp: true, dmg: 2, text: "Ballongen svever opp over skoletaket." },
    { label: "«Ballonger er for babyer»", icon: "snakk", dmg: 1, text: "Hun gjemmer ballongen bak ryggen." },
  ],
  fotball: [
    { label: "Punkter ballen", icon: "nal", sound: "hiss", takesProp: true, dmg: 3, needs: "nal", text: "Psssssss. Ballen blir til en pannekake." },
    { label: "Spark ballen opp på taket", icon: "ball", takesProp: true, dmg: 2, text: "Den blir liggende i takrenna. For alltid." },
    { label: "«Messi har lagt opp»", icon: "snakk", dmg: 1, text: "Han har aldri hørt noe verre." },
  ],
};

export const STEAL_CANDY: PrankDef = { label: "Stjel godteriet", icon: "godteri", dmg: 1, kr: 3, text: "Du tar posen. Den var nesten full." };

export interface KidDef {
  name: string;
  age: number;
  sprite: number;
  x: number;
  y: number;
  prop: Prop;
  /** The adult who looks after this kid (their name), if any. */
  guardian?: string;
  /** Where the prank scene happens. */
  place: "fortau" | "park" | "skolegard";
  future: string[];
}

export const KIDS: KidDef[] = [
  {
    name: "Emma", age: 7, sprite: SPRITES.girl, x: 14.5, y: 14.3, prop: "kritt", guardian: "Naboen", place: "fortau",
    future: ["Emma, 34. Parkeringsvakt. Skriver bøter på ambulanser.", "Emma, 41. Skriver sinte kommentarer på nett hver natt."],
  },
  {
    name: "Jonas", age: 9, sprite: SPRITES.boy, x: 12.5, y: 27.6, prop: "is", guardian: "Pappa", place: "park",
    future: ["Jonas, 38. Selger brukte biler med skjulte feil.", "Jonas, 45. Tar den siste parkeringsplassen med vilje."],
  },
  {
    name: "Sara", age: 8, sprite: SPRITES.girl2, x: 33.5, y: 10.6, prop: "ballong", guardian: "Vaktmesteren", place: "skolegard",
    future: ["Sara, 29. Influencer. Selger vitaminer som ikke virker.", "Sara, 36. Sier opp folk på e-post fredag kl. 16."],
  },
  {
    name: "Mats", age: 10, sprite: SPRITES.boy, x: 41.5, y: 11.2, prop: "fotball", guardian: "Vaktmesteren", place: "skolegard",
    future: ["Mats, 40. Fotballtrener som roper på åtteåringer.", "Mats, 33. Svarer «som nevnt i min forrige e-post» på alt."],
  },
];

export interface AdultDef {
  name: string;
  sprite: number;
  /** Walks between these points; one point = stands and turns around. */
  path: { x: number; y: number }[];
  /** For one who stands still: the directions they look in, in turn. */
  looks?: Dir[];
}

export const ADULTS: AdultDef[] = [
  { name: "Naboen", sprite: SPRITES.bald, path: [{ x: 10.5, y: 10.4 }], looks: ["down", "left", "down", "right"] },
  { name: "Pappa", sprite: SPRITES.bald, path: [{ x: 9.5, y: 28.6 }], looks: ["right", "up", "down", "right", "left"] },
  { name: "Vaktmesteren", sprite: SPRITES.janitor, path: [{ x: 30.5, y: 8.6 }, { x: 44.5, y: 8.6 }] },
];

export interface Mission {
  need: number;
  days: number;
  kr: number;
  text: string;
}

export const MISSIONS: Mission[] = [
  { need: 2, days: 60, kr: 10, text: "Første oppdrag: få to unger til å grine. Og fort. Det er din klokke som tikker, ikke min." },
  { need: 3, days: 90, kr: 20, text: "Tre unger til. Og prøv parken, jeg liker parken." },
  { need: 5, days: 150, kr: 40, text: "Fem unger. Jeg har en investor-presentasjon i helvete på fredag." },
  { need: 8, days: 240, kr: 80, text: "Åtte. Gjør meg stolt, Erling." },
];

/** A thing for sale on Rema 666, the shop on the office PC. */
export interface Ware {
  name: string;
  price: number;
  icon: IconName;
  text: string;
  /** A tool you keep (it opens a prank card). */
  item?: Item;
  /** Suspicion it takes away at once. */
  calm?: number;
  /** Shown, but not for sale yet. */
  soon?: boolean;
}

export const WARES: Ware[] = [
  { name: "Nål på stang", price: 20, icon: "nal", item: "nal", text: "Til ballonger og fotballer. Holder evig." },
  { name: "Bart og solbriller", price: 25, icon: "bart", calm: 40, text: "Ingen kjenner deg igjen. Mistanken faller med 40." },
  { name: "Grønnsåpe", price: 15, icon: "sape", soon: true, text: "Gjør sklia til en rakett." },
  { name: "Sjokolade med chili", price: 10, icon: "sjokolade", soon: true, text: "Ser snill ut. Er det ikke." },
];

export const HELP = "Piltaster/WASD: gå   E: gjør noe   Esc: lukk   M: musikk av/på";
