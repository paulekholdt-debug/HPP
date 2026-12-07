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

export type Prop = "kritt" | "is" | "ballong" | "fotball" | "matpakke" | "lekser" | "kort" | "sandslott" | "bobler" | "bamse" | "spill" | "badering" | "badeball";
/** The maps where people can be. */
export type Area = "street" | "school" | "lekeplass" | "senter" | "badet";
/** Tools you keep: the needle, soft shoes (every card one step quieter), and two things for the helpers. */
export type Item = "nal" | "sko" | "sykkel" | "bok";
export const ITEMS: Item[] = ["nal", "sko", "sykkel", "bok"];

/** What a prank does: takes something, teases, or tricks. Each kid is weak for one kind and shrugs off another. */
export type PrankKind = "ta" | "erte" | "lure";
export const KIND_NAMES: Record<PrankKind, string> = { ta: "Ta", erte: "Erte", lure: "Lure" };
/** How loud a prank is: 0 quiet, 1 some noise, 2 loud. Noise makes the watching adult look. */
export type Noise = 0 | 1 | 2;
export const NOISE_NAMES = ["Stille", "Litt bråk", "Høyt"];

export interface PrankDef {
  label: string;
  kind: PrankKind;
  noise: Noise;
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
    { label: "Bøtte med vann", kind: "ta", noise: 2, icon: "vann", sound: "splash", takesProp: true, dmg: 2, text: "Regnbuen renner ned i sluket." },
    { label: "Stjel krittet", kind: "ta", noise: 0, icon: "kritt", takesProp: true, dmg: 1, kr: 1, text: "Du putter krittet i lomma. Hun ser seg rundt." },
    { label: "«Den tegningen er stygg»", kind: "erte", noise: 0, icon: "snakk", dmg: 1, text: "Hun ser på regnbuen. Så på deg. Leppa skjelver." },
  ],
  is: [
    { label: "Mat måkene", kind: "lure", noise: 2, icon: "maake", sound: "gulls", takesProp: true, dmg: 2, text: "Ti måker stuper ned. Isen er borte på to sekunder." },
    { label: "Slikk på isen hans", kind: "ta", noise: 1, icon: "is", dmg: 2, text: "Du tar en stor slikk. Han vil ikke ha den mer." },
    { label: "«Isbilen er lagt ned»", kind: "lure", noise: 0, icon: "snakk", dmg: 1, text: "Han ser på isen sin som om det er den siste i verden." },
  ],
  ballong: [
    { label: "Nål på stang", kind: "ta", noise: 2, icon: "nal", sound: "pop", takesProp: true, dmg: 3, needs: "nal", text: "PANG. Hun står igjen med en snor." },
    { label: "Klipp snora", kind: "ta", noise: 1, icon: "saks", takesProp: true, dmg: 2, text: "Ballongen svever opp over skoletaket." },
    { label: "«Ballonger er for babyer»", kind: "erte", noise: 0, icon: "snakk", dmg: 1, text: "Hun gjemmer ballongen bak ryggen." },
  ],
  matpakke: [
    { label: "Bytt pålegget med sardiner", kind: "lure", noise: 1, icon: "fisk", takesProp: true, dmg: 2, text: "Hun åpner matpakka. Hele klassen sier «æsj» samtidig." },
    { label: "Spis matpakka hennes", kind: "ta", noise: 1, icon: "matpakke", takesProp: true, dmg: 2, text: "Du spiser begge skivene. Hun får en eplebåt av læreren." },
    { label: "«Leverpostei? Igjen?»", kind: "erte", noise: 1, icon: "snakk", dmg: 1, text: "Hun lukker boksen fort og ser ned i pulten." },
  ],
  lekser: [
    { label: "Søl kakao på leksene", kind: "ta", noise: 1, icon: "kopp", takesProp: true, dmg: 2, text: "Tre timer med brøk. Nå er det en brun innsjø." },
    { label: "Rett svarene til feil", kind: "lure", noise: 0, icon: "blyant", dmg: 2, text: "Han får 0 av 20. Læreren skriver «Kom og snakk med meg»." },
    { label: "«Det var ikke lekser i dag»", kind: "lure", noise: 0, icon: "snakk", dmg: 1, text: "Han har gjort lekser hele helgen. For ingenting." },
  ],
  kort: [
    { label: "Bytt til deg det beste kortet", kind: "lure", noise: 0, icon: "kort", takesProp: true, dmg: 2, kr: 4, text: "Hun får et gammelt busskort for det. Hun skjønner det først i morgen." },
    { label: "Søl brus på samlingen", kind: "ta", noise: 1, icon: "vann", takesProp: true, dmg: 2, text: "Alle kortene klistrer seg sammen til ett stort kort." },
    { label: "«De kortene er ikke verdt noe»", kind: "erte", noise: 0, icon: "snakk", dmg: 1, text: "Hun har spart i to år. Hun teller dem på nytt." },
  ],
  fotball: [
    { label: "Punkter ballen", kind: "ta", noise: 1, icon: "nal", sound: "hiss", takesProp: true, dmg: 3, needs: "nal", text: "Psssssss. Ballen blir til en pannekake." },
    { label: "Spark ballen opp på taket", kind: "ta", noise: 2, icon: "ball", takesProp: true, dmg: 2, text: "Den blir liggende i takrenna. For alltid." },
    { label: "«Messi har lagt opp»", kind: "lure", noise: 0, icon: "snakk", dmg: 1, text: "Han har aldri hørt noe verre." },
  ],
  sandslott: [
    { label: "Tråkk på tårnet", kind: "ta", noise: 1, icon: "spade", takesProp: true, dmg: 2, text: "Først tårnet. Så muren. Så underleppa." },
    { label: "«Flo sjø kommer snart»", kind: "lure", noise: 0, icon: "snakk", dmg: 1, text: "Hun graver en vollgrav. Det er tre mil til havet." },
    { label: "«Det ser ut som en kakehaug»", kind: "erte", noise: 0, icon: "snakk", dmg: 1, text: "Hun ser på slottet. Det ser faktisk litt ut som en kakehaug." },
  ],
  bobler: [
    { label: "Bytt såpa med vann", kind: "lure", noise: 0, icon: "vann", takesProp: true, dmg: 2, text: "Han blåser og blåser. Ingen bobler. Bare en våt pinne." },
    { label: "Stikk hull på alle boblene", kind: "ta", noise: 1, icon: "bobler", dmg: 1, text: "Pop, pop, pop. Han rekker ikke å ønske seg noe." },
    { label: "«Boblene dine er firkantet»", kind: "erte", noise: 0, icon: "snakk", dmg: 1, text: "Han ser lenge på dem. De er runde. Men nå er han usikker." },
  ],
  bamse: [
    { label: "Legg bamsen i en handlevogn", kind: "ta", noise: 1, icon: "bamse", takesProp: true, dmg: 2, text: "Herr Knapp triller av gårde mot frysedisken." },
    { label: "«Bamser blir sendt bort når man fyller sju»", kind: "lure", noise: 0, icon: "snakk", dmg: 1, text: "Hun regner på fingrene. Hun har ett år igjen med ham." },
    { label: "«Han mangler et øye»", kind: "erte", noise: 0, icon: "snakk", dmg: 1, text: "Hun teller øynene. Det er to. Hun teller igjen." },
  ],
  spill: [
    { label: "Slå av spillet hans", kind: "ta", noise: 0, icon: "spill", dmg: 2, text: "Skjermen blir svart. Ni timer uten å lagre." },
    { label: "«Det spillet er for småbarn»", kind: "erte", noise: 0, icon: "snakk", dmg: 1, text: "Han senker spillet. Så hever han det igjen, men ikke like høyt." },
    { label: "«Det finnes en juksekode: opp, opp, ned, ned»", kind: "lure", noise: 0, icon: "snakk", dmg: 1, text: "Han trykker i en halvtime. Ingenting skjer." },
  ],
  badering: [
    { label: "Slipp ut lufta av svanen", kind: "ta", noise: 1, icon: "badering", sound: "hiss", takesProp: true, dmg: 2, text: "Svanen blir en pannekake med hals." },
    { label: "«Det bor en ål i sluket»", kind: "lure", noise: 0, icon: "snakk", dmg: 1, text: "Hun ser på sluket. Sluket ser på henne." },
    { label: "«Du har armringer, baby»", kind: "erte", noise: 0, icon: "snakk", dmg: 1, text: "Hun gjemmer armene bak ryggen. Det går ikke med armringer." },
  ],
  badeball: [
    { label: "Kast ballen opp i lampa", kind: "ta", noise: 2, icon: "ball", takesProp: true, dmg: 2, text: "Den blir sittende fast. Badevakten har ikke stige." },
    { label: "«Du stuper som en planke»", kind: "erte", noise: 0, icon: "snakk", dmg: 1, text: "Han har øvd hele sommeren. Han vil ikke stupe mer i dag." },
    { label: "«Det er 30 minutter etter mat»", kind: "lure", noise: 0, icon: "snakk", dmg: 1, text: "Han setter seg på benken og ser på klokka. Han spiste for to timer siden." },
  ],
};

export const STEAL_CANDY: PrankDef = { label: "Stjel godteriet", kind: "ta", noise: 0, icon: "godteri", dmg: 1, kr: 3, text: "Du tar posen. Den var nesten full." };

export interface KidDef {
  name: string;
  age: number;
  sprite: number;
  x: number;
  y: number;
  prop: Prop;
  /** The adult who looks after this kid (their name), if any. */
  guardian?: string;
  /** One line that hints at what hurts (the weak kind) when you meet the kid. */
  hint: string;
  /** Hurts one step more. */
  weak: PrankKind;
  /** Hurts one step less. */
  tough: PrankKind;
  /** Where the prank scene happens. */
  place: "fortau" | "park" | "skolegard" | "klasserom" | "korridor" | "gymsal" | "lekeplass" | "kjopesenter" | "svommehall";
  /** The map the kid is on (default: the street). */
  area?: Area;
  future: string[];
}

export const KIDS: KidDef[] = [
  {
    name: "Emma", age: 7, sprite: SPRITES.girl, x: 14.5, y: 14.3, prop: "kritt", guardian: "Naboen", place: "fortau",
    hint: "Hun er veldig stolt av regnbuen sin. Den tåler ikke kritikk.", weak: "erte", tough: "lure",
    future: ["Emma, 34. Parkeringsvakt. Skriver bøter på ambulanser.", "Emma, 41. Skriver sinte kommentarer på nett hver natt."],
  },
  {
    name: "Jonas", age: 9, sprite: SPRITES.boy, x: 12.5, y: 27.6, prop: "is", guardian: "Pappa", place: "park",
    hint: "Han tror på alt voksne sier.", weak: "lure", tough: "erte",
    future: ["Jonas, 38. Selger brukte biler med skjulte feil.", "Jonas, 45. Tar den siste parkeringsplassen med vilje."],
  },
  {
    name: "Sara", age: 8, sprite: SPRITES.girl2, x: 33.5, y: 10.6, prop: "ballong", guardian: "Vaktmesteren", place: "skolegard",
    hint: "Ballongen er det fineste hun eier.", weak: "ta", tough: "erte",
    future: ["Sara, 29. Influencer. Selger vitaminer som ikke virker.", "Sara, 36. Sier opp folk på e-post fredag kl. 16."],
  },
  {
    name: "Mats", age: 10, sprite: SPRITES.boy, x: 41.5, y: 11.2, prop: "fotball", guardian: "Vaktmesteren", place: "skolegard",
    hint: "Han har fem baller hjemme, men tåler ikke å bli ledd av.", weak: "erte", tough: "ta",
    future: ["Mats, 40. Fotballtrener som roper på åtteåringer.", "Mats, 33. Svarer «som nevnt i min forrige e-post» på alt."],
  },
  // inside the school (src/map.ts: buildSchool), open from stage 2
  {
    name: "Ida", age: 9, sprite: SPRITES.girl, x: 3.5, y: 9.6, prop: "matpakke", guardian: "Læreren", place: "klasserom", area: "school",
    hint: "Hun bryr seg veldig om hva de andre i klassen synes.", weak: "erte", tough: "ta",
    future: ["Ida, 37. Spiser kollegenes lunsj fra kjøleskapet og skylder på vaskehjelpen.", "Ida, 44. Sender «Hvem tok yoghurten min?» til hele firmaet."],
  },
  {
    name: "Oskar", age: 11, sprite: SPRITES.boy, x: 9.5, y: 9.6, prop: "lekser", guardian: "Læreren", place: "klasserom", area: "school",
    hint: "Han stoler blindt på det som står skrevet.", weak: "lure", tough: "erte",
    future: ["Oskar, 39. Revisor. Finner feil i alt, også i bryllupstalen din.", "Oskar, 46. Retter skrivefeil i kommentarfeltet til NRK."],
  },
  {
    name: "Nora", age: 10, sprite: SPRITES.girl2, x: 14.5, y: 2.9, prop: "kort", guardian: "Rektor", place: "korridor", area: "school",
    hint: "Hun har samlet i to år, og ingen lurer henne.", weak: "ta", tough: "lure",
    future: ["Nora, 35. Selger «sjeldne» NFT-er til pensjonister.", "Nora, 42. Bytter alltid til seg det beste stykket av kaka."],
  },
  {
    name: "Theo", age: 8, sprite: SPRITES.boy, x: 17.5, y: 9.4, prop: "fotball", guardian: "Gymlæreren", place: "gymsal", area: "school",
    hint: "Han er minst i klassen, og han vet det.", weak: "erte", tough: "lure",
    future: ["Theo, 41. Velger alltid lag sist med vilje.", "Theo, 36. Sier «det er bare en lek» når han taper."],
  },
  // the playground (src/map.ts: buildPlayground), by bus from stage 2
  {
    name: "Lea", age: 6, sprite: SPRITES.girl, x: 5.5, y: 5.4, prop: "sandslott", guardian: "Bestemor", place: "lekeplass", area: "lekeplass",
    hint: "Hun har bygd på slottet i en time. Det betyr alt.", weak: "ta", tough: "erte",
    future: ["Lea, 38. Eiendomsutvikler. River alt som er gammelt og fint.", "Lea, 44. Klager naboens hekk inn til kommunen hver vår."],
  },
  {
    name: "Sander", age: 7, sprite: SPRITES.boy, x: 15.5, y: 8.6, prop: "bobler", guardian: "Barnehagetanta", place: "lekeplass", area: "lekeplass",
    hint: "Han tror at hver boble er et ønske.", weak: "lure", tough: "ta",
    future: ["Sander, 40. Selger forsikring mot ting som aldri skjer.", "Sander, 35. Lover alltid å ringe tilbake. Ringer aldri."],
  },
  // the shopping centre (buildMall), by bus from stage 3
  {
    name: "Ella", age: 6, sprite: SPRITES.girl2, x: 5.5, y: 9.4, prop: "bamse", guardian: "Mamma", place: "kjopesenter", area: "senter",
    hint: "Bamsen heter Herr Knapp. Hun tror på alt om ham.", weak: "lure", tough: "erte",
    future: ["Ella, 39. Husker hver krone noen skylder henne, også fra 1. klasse.", "Ella, 46. Stjeler pennene på banken. Alle sammen."],
  },
  {
    name: "Adrian", age: 12, sprite: SPRITES.boy, x: 18.5, y: 5.6, prop: "spill", guardian: "Vekteren", place: "kjopesenter", area: "senter",
    hint: "Han er på nivå 99. Han er veldig stolt.", weak: "erte", tough: "lure",
    future: ["Adrian, 36. Sier «jeg skal bare» i fire timer.", "Adrian, 42. Går ut av Teams-møter når han taper en diskusjon."],
  },
  // the swimming hall (buildPool), by bus from stage 4
  {
    name: "Maja", age: 7, sprite: SPRITES.girl, x: 3.5, y: 6.6, prop: "badering", guardian: "Badevakten", place: "svommehall", area: "badet",
    hint: "Hun har akkurat turt å gå uti der det er dypt.", weak: "lure", tough: "ta",
    future: ["Maja, 37. Sender kjedebrev om ål i vannrørene.", "Maja, 43. Har aldri badet i havet. Det kan bo noe der."],
  },
  {
    name: "Filip", age: 9, sprite: SPRITES.boy, x: 18.5, y: 6.6, prop: "badeball", guardian: "Svømmelæreren", place: "svommehall", area: "badet",
    hint: "Han kan stupe og vil at alle skal se det.", weak: "erte", tough: "lure",
    future: ["Filip, 41. Viser fram den nye båten sin til alle. Ingen spør.", "Filip, 34. Legger ut bilder fra treningen hver morgen kl. 5."],
  },
];

export interface AdultDef {
  name: string;
  sprite: number;
  /** Walks between these points; one point = stands and turns around. */
  path: { x: number; y: number }[];
  /** For one who stands still: the directions they look in, in turn. */
  looks?: Dir[];
  /** The map they are on (default: the street). */
  area?: Area;
}

export const ADULTS: AdultDef[] = [
  { name: "Naboen", sprite: SPRITES.bald, path: [{ x: 10.5, y: 10.4 }], looks: ["down", "left", "down", "right"] },
  { name: "Pappa", sprite: SPRITES.bald, path: [{ x: 9.5, y: 28.6 }], looks: ["right", "up", "down", "right", "left"] },
  { name: "Vaktmesteren", sprite: SPRITES.janitor, path: [{ x: 30.5, y: 8.6 }, { x: 44.5, y: 8.6 }] },
  { name: "Læreren", sprite: SPRITES.bald, area: "school", path: [{ x: 6.5, y: 7.2 }], looks: ["down", "left", "down", "right", "up"] },
  { name: "Rektor", sprite: SPRITES.bald, area: "school", path: [{ x: 3.5, y: 3.4 }, { x: 21.5, y: 3.4 }] },
  { name: "Gymlæreren", sprite: SPRITES.janitor, area: "school", path: [{ x: 20.5, y: 7.4 }], looks: ["left", "down", "left", "up"] },
  { name: "Bestemor", sprite: SPRITES.girl2, area: "lekeplass", path: [{ x: 8.5, y: 8.6 }], looks: ["up", "left", "right", "up"] },
  { name: "Barnehagetanta", sprite: SPRITES.girl, area: "lekeplass", path: [{ x: 11.5, y: 4.6 }, { x: 18.5, y: 4.6 }] },
  { name: "Mamma", sprite: SPRITES.girl2, area: "senter", path: [{ x: 7.5, y: 9.4 }], looks: ["left", "down", "right", "up"] },
  { name: "Vekteren", sprite: SPRITES.janitor, area: "senter", path: [{ x: 3.5, y: 11.4 }, { x: 20.5, y: 11.4 }] },
  { name: "Badevakten", sprite: SPRITES.janitor, area: "badet", path: [{ x: 3.5, y: 2.6 }, { x: 18.5, y: 2.6 }] },
  { name: "Svømmelæreren", sprite: SPRITES.bald, area: "badet", path: [{ x: 15.5, y: 9.6 }], looks: ["right", "up", "left", "up"] },
];

/** The bus stop on the street: where it goes, from which stage, and where you get off. */
export interface BusStop {
  area: Area;
  name: string;
  stage: number;
  at: { x: number; y: number };
}

export const BUS: BusStop[] = [
  { area: "lekeplass", name: "Lekeplassen", stage: 2, at: { x: 11.5, y: 12.4 } },
  { area: "senter", name: "Kjøpesenteret", stage: 3, at: { x: 11.5, y: 12.4 } },
  { area: "badet", name: "Svømmehallen", stage: 4, at: { x: 10.5, y: 10.4 } },
];

/** Helpers you hire in the office: each works one map on his own, and his conscience runs out unless you pay more. */
export interface HelperDef {
  name: string;
  age: number;
  sprite: number;
  cap: string;
  area: Area;
  /** Where the helper starts. */
  x: number;
  y: number;
  stage: number;
  price: number;
  text: string;
}

export const HELPERS: HelperDef[] = [
  {
    name: "Kevin", age: 15, sprite: SPRITES.boy, cap: "#dc2626", area: "street", x: 40.5, y: 30.2, stage: 2, price: 50,
    text: "Gjør hva som helst for penger. Han går rundt i gata og erter unger mens du gjør andre ting.",
  },
  {
    name: "Vanessa", age: 16, sprite: SPRITES.girl2, cap: "#7c3aed", area: "senter", x: 11.5, y: 12.4, stage: 3, price: 90,
    text: "Jobber egentlig i parfymeavdelingen. Hun tar kjøpesenteret for deg i lunsjen.",
  },
];

export interface Mission {
  /** Kids to make cry. */
  need: number;
  days: number;
  kr: number;
  text: string;
  /** Only kids on this map count. */
  area?: Area;
  /** The last job: done by calling the devil with this many souls. It starts the ending. */
  finale?: number;
}

export const MISSIONS: Mission[] = [
  { need: 2, days: 60, kr: 10, text: "Første oppdrag: få to unger til å grine. Og fort. Det er din klokke som tikker, ikke min." },
  { need: 3, days: 90, kr: 20, text: "Tre unger til. Og prøv parken, jeg liker parken." },
  { need: 5, days: 150, kr: 40, text: "Fem unger. Jeg har en investor-presentasjon i helvete på fredag." },
  { need: 8, days: 240, kr: 80, text: "Åtte. Gjør meg stolt, Erling." },
  { need: 3, days: 120, kr: 60, area: "school", text: "Skolen er åpen for deg nå. Tre unger der inne. Rektor jobber for meg, men det vet han ikke." },
  { need: 2, days: 100, kr: 50, area: "lekeplass", text: "Ta bussen til lekeplassen. To unger. Bestemor ser dårlig, men hun hører alt." },
  { need: 2, days: 140, kr: 80, area: "senter", text: "Kjøpesenteret. To unger der. Foreldre med dårlig tid er mine beste venner." },
  { need: 10, days: 300, kr: 120, text: "Ti. Jeg har lovet styret vekst i alle kvartaler." },
  { need: 2, days: 160, kr: 100, area: "badet", text: "Svømmehallen. Klor, våte håndklær og en badevakt som aldri blunker. To unger." },
  { need: 0, days: 0, kr: 0, finale: 30, text: "Når du har 30 sjeler, ringer du meg. Da skal vi snakke om kontrakten din." },
];

/** A thing for sale on Rema 666, the shop on the office PC. */
export interface Ware {
  name: string;
  price: number;
  icon: IconName;
  text: string;
  /** A tool you keep (it opens a prank card). */
  item?: Item;
  /** Used up: each one bought gives this card once, at any kid. */
  card?: PrankDef;
  /** Suspicion it takes away at once. */
  calm?: number;
  /** Shown, but not for sale yet. */
  soon?: boolean;
  /** For sale from this stage. */
  stage?: number;
}

export const WARES: Ware[] = [
  { name: "Nål på stang", price: 20, icon: "nal", item: "nal", text: "Til ballonger og fotballer. Holder evig." },
  { name: "Bart og solbriller", price: 25, icon: "bart", calm: 40, text: "Ingen kjenner deg igjen. Mistanken faller med 40." },
  {
    name: "Grønnsåpe", price: 15, icon: "sape", text: "Ett kort: grønnsåpe i skoa. Virker på alle unger.",
    card: { label: "Grønnsåpe i skoa", kind: "lure", noise: 1, icon: "sape", dmg: 2, text: "Det skummer i hvert skritt. Hele gata hører det: squish, squish." },
  },
  {
    name: "Sjokolade med chili", price: 10, icon: "sjokolade", text: "Ett kort: gi bort sjokolade. Ser snill ut. Er det ikke.",
    card: { label: "Gi bort sjokolade", kind: "lure", noise: 0, icon: "sjokolade", dmg: 2, text: "Smil. Så svette. Så en hel liter melk." },
  },
  {
    name: "Prompepute", price: 12, icon: "pute", text: "Ett kort: under ungen når hun setter seg. Erter for to.",
    card: { label: "Prompepute", kind: "erte", noise: 1, icon: "pute", dmg: 2, text: "Prrrt. Alle snur seg. Hun sier det var puta. Ingen tror henne." },
  },
  {
    name: "Falsk invitasjon", price: 18, icon: "brev", stage: 2, text: "Ett kort: bursdag hos den kuleste i klassen. Det finnes ingen bursdag.",
    card: { label: "Falsk invitasjon", kind: "lure", noise: 0, icon: "brev", dmg: 3, text: "Han har pakket inn en gave. Han står i en tom gang og venter." },
  },
  { name: "Myke sko", price: 40, icon: "sko", item: "sko", stage: 2, text: "Alle kort blir ett hakk stillere. Du lister deg." },
  { name: "Sykkel til hjelperne", price: 60, icon: "sykkel", item: "sykkel", stage: 2, text: "Hjelperne dine kommer fram dobbelt så fort." },
  { name: "Motivasjonsbok", price: 45, icon: "bok", item: "bok", stage: 2, text: "«Tenk som en vinner.» Samvittigheten til hjelperne holder dobbelt så lenge." },
];

/** What the game knows when it decides whether a mail arrives. */
export interface MailFacts {
  stage: number;
  missionIdx: number;
  timesCaught: number;
  bought: number;
}

/** E-mail on the office PC. A mail arrives once, when `when` first says yes. A bonus job pays when that kid cries. */
export interface Mail {
  id: string;
  from: string;
  subject: string;
  body: string;
  when: (f: MailFacts) => boolean;
  bonus?: { kid: string; kr: number; days: number };
}

export const MAILS: Mail[] = [
  {
    id: "kontrakt", from: "Djevelen", subject: "Kontrakten din (kopi)", when: () => true,
    body: "Punkt 1: Du lever så lenge du gjør barn miserable.\nPunkt 2: Ingen fysisk skade. Det er juks, og det gir dårlige sjeler.\nPunkt 3: Se punkt 1.",
  },
  {
    id: "bank", from: "Helvetes Sparebank", subject: "Renters rente", when: () => true,
    body: "Penger i Nettbanken vokser med 3 % hvert minutt. Og politiet kan ikke ta dem. Hilsen Helvetes Sparebank, siden år 0.",
  },
  {
    id: "rema", from: "Rema 666", subject: "Takk for handelen", when: (f) => f.bought > 0,
    body: "Pakken er levert. Vi leverer alt, overalt, alltid. Også til kjellere. Også til deg.",
  },
  {
    id: "facebook", from: "Nabolaget (Facebook-gruppe)", subject: "Mistenkelig mann", when: (f) => f.timesCaught > 0,
    body: "Har noen sett en voksen mann som snakker med barn ved kiosken? Han så trist ut. Og litt sliten. Hilsen Bente.",
  },
  {
    id: "mats", from: "Djevelen", subject: "Bonus: Mats", when: (f) => f.missionIdx >= 2,
    body: "Mats scoret tre mål i friminuttet i dag. Det må stoppes. Få ham til å grine: 25 kr og 30 dager ekstra.",
    bonus: { kid: "Mats", kr: 25, days: 30 },
  },
  {
    id: "skolen", from: "Djevelen", subject: "Skoledøra er åpen", when: (f) => f.stage >= 2,
    body: "Gratulerer med trinn 2. Døra i skolegården er åpen for deg nå. Rektor går i korridoren. Han ser alt, men forstår lite.",
  },
  {
    id: "oskar", from: "Djevelen", subject: "Bonus: Oskar", when: (f) => f.missionIdx >= 5,
    body: "Oskar har levert leksene før tiden hele året. Det er unaturlig. Få ham til å grine: 30 kr og 45 dager ekstra.",
    bonus: { kid: "Oskar", kr: 30, days: 45 },
  },
  {
    id: "reklame", from: "Djevelen", subject: "Reklamebyrået har åpnet", when: (f) => f.stage >= 3,
    body: "Nå kan du nå mange barn på én gang. Reklamebyrået i kjelleren er åpent. Én løgn på TV er verdt hundre i parken.",
  },
];

/** The ad agency in the office (stage 3): each campaign once, many souls at once. */
export interface Campaign {
  name: string;
  price: number;
  souls: number;
  text: string;
}

export const CAMPAIGNS: Campaign[] = [
  { name: "Plakat: «Leksefri uke er avlyst»", price: 40, souls: 2, text: "Plakatene henger på alle lyktestolper. Klassene sukker i kor." },
  { name: "Radio: «Isbilen kommer ikke i år»", price: 120, souls: 5, text: "Ingen hører på radio. Men alle foreldre gjør det, og de sier det videre." },
  { name: "TV: «Sommerferien er flyttet til november»", price: 250, souls: 10, text: "Dagsrevyen tar saken. Statsministeren må svare. Det hjelper ikke." },
];

export const HELP = "Piltaster/WASD: gå   E: gjør noe   Esc: meny   M: musikk av/på";
