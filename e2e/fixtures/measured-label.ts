// Filler words, appended to a label to push it onto more lines in a narrow
// field. Three classes, so the list holds options of three visibly different
// heights: the case where no single `itemHeight` is right. The cycle is three
// long, so a set filtered by alternating tags holds all three heights in a
// different order. No test relies on the line count each produces.
const FILLER = "wrapping";
const FILLER_WORDS = [0, 6, 14];

export function label(prefix: string, index: number) {
  const words = FILLER_WORDS[index % FILLER_WORDS.length];
  return [prefix, ...Array.from({ length: words }, () => FILLER)].join(" ");
}
