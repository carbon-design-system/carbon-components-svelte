import type { MergePart } from "./merge-texts.js";

export type MergeChoice =
  { from: "current" | "incoming" } | { from: "own"; lines: string[] };

export interface ConflictState {
  /** From 1. It stays the same while the typed text is kept. */
  id: number;
  part: MergePart;
  choice: MergeChoice | undefined;
  /** An open editor opens a decided conflict again, until Cancel. */
  isEditing: boolean;
}

export function createConflictStates(): (
  parts: ReadonlyArray<MergePart>,
) => ConflictState[];
