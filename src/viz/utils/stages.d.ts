export type Stage<Id extends string | number = string> = {
  id: Id;
  label: string;
  /** How much of the run the stage took. */
  value: number;
};

export type StageRun<Id extends string | number = string> = {
  id: string | number;
  label: string;
  /** The stages, in the order they ran. */
  stages: ReadonlyArray<Stage<Id>>;
};

/** A stage in one run. Without it there, a point where it would be. */
export type StagePart = {
  value: number;
  missing: boolean;
  /** From the start of the run, in percent of the longest one. */
  startPct: number;
  endPct: number;
};

export type StageChange<Id extends string | number = string> = {
  id: Id;
  label: string;
  parts: [StagePart, StagePart];
  /** What the second run took more than the first. */
  change: number;
};

export type StageComparison<Id extends string | number = string> = {
  stages: StageChange<Id>[];
  totals: [number, number];
  /** Both totals in percent of the longest run. */
  totalPcts: [number, number];
  /** The stage that changed most, the first of several, or `null`. */
  largest: Id | null;
};

export function compareStages<Id extends string | number>(
  first: ReadonlyArray<Stage<Id>>,
  second: ReadonlyArray<Stage<Id>>,
): StageComparison<Id>;

/** The part of a band, in percent, where a line of text stays inside it. */
export function bandRoom(
  parts: readonly [StagePart, StagePart],
  textShare: number,
): { startPct: number; endPct: number } | null;
