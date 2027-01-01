/** What a program wrote into its output for a terminal to show. */
export type AnsiStyle = {
  color?: "red" | "green" | "yellow" | "blue" | "purple" | "cyan" | "gray";
  bold?: boolean;
  dim?: boolean;
};

export type AnsiRun = AnsiStyle & { start: number; end: number };

/** `text` without its codes, and the places that had a color or a weight. */
export function readAnsi(text: string): { text: string; runs: AnsiRun[] };

/** The parts of a line, split where their color changes. A mark keeps none. */
export function styleParts<
  Part extends { start: number; text: string; mark: boolean },
>(parts: Part[], runs: ReadonlyArray<AnsiRun>): Array<Part & AnsiStyle>;
