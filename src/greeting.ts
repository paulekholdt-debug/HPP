// A small example so `npm test` has something to run. Replace it when the real code arrives.
export function greeting(names: string[]): string {
  if (names.length === 0) return "Hei!";
  if (names.length === 1) return `Hei, ${names[0]}!`;
  return `Hei, ${names.slice(0, -1).join(", ")} og ${names[names.length - 1]}!`;
}
