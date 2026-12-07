// Small pixel pictures for the prank cards, drawn by hand: 12 x 12, one letter per pixel ("." = nothing).
// K outline, W white, G grey, B blue, b light blue, R red, P pink, O orange, Y yellow, N brown.

export const ICON_COLORS: Record<string, string> = {
  K: "#1f2937", W: "#f9fafb", G: "#9ca3af", B: "#3b82f6", b: "#bfdbfe", R: "#dc2626", P: "#f9a8d4",
  O: "#d97706", Y: "#facc15", N: "#92400e",
};

export const ICONS = {
  vann: [
    "....b..b....",
    "..b..bb..b..",
    "....bBBb....",
    "..KKKKKKKK..",
    "..KGBBBBGK..",
    "..KGGGGGGK..",
    "...KGGGGK...",
    "...KGGGGK...",
    "...KGGGGK...",
    "...KGGGGK...",
    "....KKKK....",
    "............",
  ],
  maake: [
    "............",
    "............",
    ".KK......KK.",
    "KWWK....KWWK",
    "..WWK..KWW..",
    "...WWKKWW...",
    "....WWWWOO..",
    "....GWWWO...",
    ".....GGG....",
    "............",
    "............",
    "............",
  ],
  nal: [
    "..........GG",
    ".........GG.",
    "........GG..",
    ".......RR...",
    "......NN....",
    ".....NN.....",
    "....NN......",
    "...NN.......",
    "..NN........",
    ".NN.........",
    "NN..........",
    "............",
  ],
  saks: [
    ".G........G.",
    "..G......G..",
    "...G....G...",
    "....G..G....",
    ".....GG.....",
    ".....GG.....",
    "....R..R....",
    "...R....R...",
    "..RR....RR..",
    ".R..R..R..R.",
    ".R..R..R..R.",
    "..RR....RR..",
  ],
  ball: [
    "....KKKK....",
    "..KKWWWWKK..",
    ".KWWKKWWWWK.",
    ".KWKKKKWWWK.",
    "KWWWKKWWWKKK",
    "KWWWWWWWWKKK",
    "KKWWWWWWWWWK",
    "KKKWWWWWWWWK",
    ".KKKWWKKWWK.",
    ".KWWWKKKKWK.",
    "..KKWWWWKK..",
    "....KKKK....",
  ],
  snakk: [
    "............",
    ".KKKKKKKKKK.",
    "KWWWWWWWWWWK",
    "KWWWWRRWWWWK",
    "KWWWWRRWWWWK",
    "KWWWWRRWWWWK",
    "KWWWWWWWWWWK",
    "KWWWWRRWWWWK",
    ".KKKWKKKKKK.",
    "...KWK......",
    "...KK.......",
    "............",
  ],
  godteri: [
    "............",
    "............",
    "............",
    "PP..KKKK..PP",
    "PPPKRWRRKPPP",
    ".PKRRRWRRKP.",
    ".PKRRWRRRKP.",
    "PPPKRRRWKPPP",
    "PP..KKKK..PP",
    "............",
    "............",
    "............",
  ],
  kritt: [
    "............",
    ".........RR.",
    "........RR..",
    ".......RR...",
    "..YY..RR....",
    "...YY.......",
    "....YY......",
    ".....YY..BB.",
    "........BB..",
    ".......BB...",
    "......BB....",
    "............",
  ],
  is: [
    "....PPPP....",
    "...PPPPPP...",
    "...PWPPPP...",
    "...PPPPPP...",
    "....PPPP....",
    "...OOOOOO...",
    "...ONONON...",
    "....OOOO....",
    "....ONOO....",
    ".....OO.....",
    ".....OO.....",
    "............",
  ],
};

export type IconName = keyof typeof ICONS;

export function drawIcon(g: CanvasRenderingContext2D, name: IconName, x: number, y: number, p: number): void {
  ICONS[name].forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const c = row[i];
      if (c === ".") continue;
      g.fillStyle = ICON_COLORS[c];
      g.fillRect(Math.round(x + i * p), Math.round(y + j * p), Math.ceil(p), Math.ceil(p));
    }
  });
}
