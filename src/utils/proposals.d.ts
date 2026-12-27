import type { Readable } from "svelte/store";

export interface ProposalItem<Value = string> {
  /** The place, such as `"605-town"` or the name of a field. */
  id: string;
  /** The value of today. */
  from: Value;
  /**
   * The value that is proposed. A function gets what every other place
   * shows now, for a time that depends on another time. It is fixed once
   * the proposal is accepted.
   */
  to: Value | ((values: Readonly<Record<string, Value>>) => Value);
  /** The reason that it shares with others. They are decided together. */
  by: string;
  /** It isn't like the others: `accept` leaves it for a decision of its own. */
  hold?: boolean;
}

export interface Proposal<Value = string> {
  id: string;
  by: string;
  hold: boolean;
  /** The `status` of its `ProposedChange`. */
  status: "proposed" | "accepted" | "dismissed";
  from: Value;
  to: Value;
  /** What the place shows: `to` until it is dismissed, or what was typed. */
  shown: Value;
  /** What holds now, to save: `from` until it is accepted. */
  value: Value;
  /** Whether somebody typed their own value. */
  typed: boolean;
}

export interface ProposalReason {
  by: string;
  /** How many `accept(by)` takes. */
  ready: number;
  /** How many wait for a decision of their own. */
  held: number;
  accepted: number;
}

export interface ProposalsState<Value = string> {
  /** The proposals by id. */
  items: Record<string, Proposal<Value>>;
  /** The reasons, in the order they first came. */
  reasons: ProposalReason[];
}

export interface Proposals<Value = string> extends Readable<
  ProposalsState<Value>
> {
  /** Add proposals. One for a place that has one already replaces it. */
  add: (items: ReadonlyArray<ProposalItem<Value>>) => void;
  /** Accept all that share a reason, but not those on `hold`. */
  accept: (by: string) => void;
  /** Dismiss all that share a reason, with those on `hold`. */
  dismiss: (by: string) => void;
  /** Take back the last `accept` or `dismiss` of a reason. */
  undo: (by: string) => void;
  /** Accept one, on `hold` or not. */
  acceptOne: (id: string) => void;
  /** Put the value of today back in one place. */
  putBack: (id: string) => void;
  /** Make a value the person's own. No later decision changes it. */
  type: (id: string, value: Value) => void;
}

/**
 * Keep what an assistant proposes, and what people decide about it, for the
 * `ProposedChange` boxes of a page. One reason is one decision.
 */
export function createProposals<Value = string>(
  items?: ReadonlyArray<ProposalItem<Value>>,
): Proposals<Value>;
