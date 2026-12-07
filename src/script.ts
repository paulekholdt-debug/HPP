// The animations: the opening (Erling at the doctor, then the summoning in the cellar) and the ending (the devil comes
// back with an offer; you choose, then one of two endings plays).
// Each line has a voice file in public/audio/intro/ (made with ElevenLabs, see README.md).

export type Speaker = "lege" | "erling" | "djevel";
export type Place = "doctor" | "cellar";

export type Step =
  | { kind: "card"; text: string; seconds: number }
  | { kind: "line"; place: Place; who: Speaker; text: string; audio: string }
  | { kind: "event"; place: Place; name: "summon" | "sign" | "vanish"; seconds: number };

export const SPEAKERS: Record<Speaker, { name: string; color: string }> = {
  lege: { name: "Legen", color: "#93c5fd" },
  erling: { name: "Erling", color: "#fde68a" },
  djevel: { name: "Djevelen", color: "#f87171" },
};

const D: Place = "doctor";
const C: Place = "cellar";

export const SCRIPT: Step[] = [
  { kind: "card", text: "Legekontoret. En helt vanlig onsdag.", seconds: 2.6 },
  { kind: "line", place: D, who: "lege", audio: "l01", text: "Erling. Sett deg. Prøvesvarene dine har kommet tilbake." },
  { kind: "line", place: D, who: "erling", audio: "l02", text: "Er det kolesterolet igjen? Jeg har kuttet ut smøret. Nesten." },
  { kind: "line", place: D, who: "lege", audio: "l03", text: "Det er ikke kolesterolet. Erling ... du har tolv måneder igjen å leve." },
  { kind: "line", place: D, who: "erling", audio: "l04", text: "Tolv måneder? Men jeg har jo ikke engang betalt ned hytta!" },
  { kind: "line", place: D, who: "lege", audio: "l05", text: "Jeg anbefaler at du bruker tiden godt. Reis litt. Vær sammen med familien." },
  { kind: "line", place: D, who: "erling", audio: "l06", text: "Jeg har ikke familie. Jeg har en katt. Og den liker meg ikke." },
  { kind: "line", place: D, who: "lege", audio: "l07", text: "Da ... kanskje en hobby?" },
  { kind: "card", text: "Samme kveld. I kjelleren.", seconds: 2.6 },
  { kind: "line", place: C, who: "erling", audio: "l08", text: "Okei. Fem lys. Et pentagram. Og en bok fra loppemarkedet til nittini kroner. Det får holde." },
  { kind: "line", place: C, who: "erling", audio: "l09", text: "Mørkets fyrste! Herre over helvete! Jeg påkaller deg!" },
  { kind: "event", place: C, name: "summon", seconds: 2.8 },
  { kind: "line", place: C, who: "djevel", audio: "l10", text: "Det er onsdag, Erling. Jeg har yoga på onsdager. Hva vil du?" },
  { kind: "line", place: C, who: "erling", audio: "l11", text: "Jeg vil ikke dø. Legen sa tolv måneder." },
  { kind: "line", place: C, who: "djevel", audio: "l12", text: "Alle vil leve, Erling. Men hva har du å tilby? Sjelen din? Jeg har sett den. Den er ... brukt." },
  { kind: "line", place: C, who: "erling", audio: "l13", text: "Jeg gjør hva som helst!" },
  { kind: "line", place: C, who: "djevel", audio: "l14", text: "Hør her. Én sjel nå? Sløsing. Men et ødelagt barn i dag blir en råtten voksen om tretti år. Det kalles renters rente." },
  { kind: "line", place: C, who: "djevel", audio: "l15", text: "Gjør barn miserable, Erling. Så lenge du gjør det, lever du. For alltid." },
  { kind: "line", place: C, who: "erling", audio: "l16", text: "Barn? Jeg har aldri likt barn uansett." },
  { kind: "line", place: C, who: "djevel", audio: "l17", text: "Da er vi enige. Signer her." },
  { kind: "line", place: C, who: "erling", audio: "l18", text: "Med blod?" },
  { kind: "line", place: C, who: "djevel", audio: "l19", text: "Kulepenn holder. Vi er ikke i middelalderen." },
  { kind: "event", place: C, name: "sign", seconds: 2.2 },
  { kind: "line", place: C, who: "djevel", audio: "l20", text: "Jeg ringer deg." },
  { kind: "event", place: C, name: "vanish", seconds: 1.6 },
  { kind: "card", text: "Pakten var inngått.", seconds: 2.6 },
];

/** The ending, part 1: up to the offer. The game then asks what Erling answers. */
export const ENDING: Step[] = [
  { kind: "card", text: "Kjelleren. Tretti sjeler senere.", seconds: 2.6 },
  { kind: "line", place: C, who: "erling", audio: "e01", text: "Mørkets fyrste! Det er meg igjen. Erling. Fra kjelleren." },
  { kind: "event", place: C, name: "summon", seconds: 2.8 },
  { kind: "line", place: C, who: "djevel", audio: "e02", text: "Jeg vet hvem du er, Erling. Du henger på oppslagstavla i helvete. Månedens medarbeider." },
  { kind: "line", place: C, who: "erling", audio: "e03", text: "Betyr det at jeg får leve?" },
  { kind: "line", place: C, who: "djevel", audio: "e04", text: "Det betyr at jeg har et tilbud. Fast stilling. Mellomleder i helvete. Evig liv, og kontor uten vindu." },
  { kind: "line", place: C, who: "erling", audio: "e05", text: "Og hvis jeg sier nei?" },
  { kind: "line", place: C, who: "djevel", audio: "e06", text: "Da river vi kontrakten. Du får tilbake de tolv månedene dine. Ikke ett sekund mer." },
];

/** The ending if Erling takes the job. */
export const ENDING_JOB: Step[] = [
  { kind: "line", place: C, who: "erling", audio: "e07", text: "Får jeg kaffemaskin?" },
  { kind: "line", place: C, who: "djevel", audio: "e08", text: "Du får en kaffemaskin som lager lunken kaffe. Til evig tid. Velkommen på laget." },
  { kind: "event", place: C, name: "sign", seconds: 2.2 },
  { kind: "event", place: C, name: "vanish", seconds: 1.6 },
  { kind: "card", text: "Erling har fortsatt ikke betalt ned hytta.", seconds: 3 },
];

/** The ending if Erling tears up the contract. */
export const ENDING_NO: Step[] = [
  { kind: "line", place: C, who: "erling", audio: "e09", text: "Riv den. Jeg vil heller ha tolv ordentlige måneder." },
  { kind: "line", place: C, who: "djevel", audio: "e10", text: "Sentimentalt. Kvalmende. Greit." },
  { kind: "event", place: C, name: "vanish", seconds: 1.6 },
  { kind: "card", text: "Erling brukte de tolv månedene på hytta.", seconds: 3 },
  { kind: "card", text: "Katten begynte å like ham.", seconds: 3 },
  { kind: "card", text: "Slutt.", seconds: 3 },
];

/**
 * The devil, drawn by hand: 16 x 22 pixels. A business devil: horns, grin, black suit, red tie.
 * H horn, R red skin, r dark red, Y eye, K black, W white.
 */
export const DEVIL = [
  "...H........H...",
  "...HH......HH...",
  "....HRRRRRRH....",
  "...RRRRRRRRRR...",
  "...RRRRRRRRRR...",
  "...RKYRRRRYKR...",
  "...RRRRRRRRRR...",
  "...RRrRRRRrRR...",
  "....RWKWKWKR....",
  ".....RRRRRR.....",
  "......rRRr......",
  "....KKKWWKKK....",
  "...KKKKWRWKKK...",
  "..KKKKKWRWKKKKK.",
  "..KKKKKKRKKKKKK.",
  "..RKKKKKRKKKKKR.",
  "..RKKKKKKKKKKKR.",
  "...KKKKKKKKKKK..",
  "...KKKK...KKKK..",
  "...KKKK...KKKK..",
  "...KKK.....KKK..",
  "..rrrr.....rrrr.",
];

export const DEVIL_COLORS: Record<string, string> = {
  H: "#f5e6c8", R: "#dc2626", r: "#7f1d1d", Y: "#facc15", K: "#111827", W: "#f9fafb",
};
