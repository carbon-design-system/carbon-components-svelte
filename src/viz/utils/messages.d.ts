export type SequenceParticipant = {
  id: string | number;
  label: string;
  /** The color of the bars while it works, gray by default. */
  color?:
    | "red"
    | "magenta"
    | "purple"
    | "blue"
    | "cyan"
    | "teal"
    | "green"
    | "gray"
    | "cool-gray"
    | "warm-gray";
};

export type SequenceMessage = {
  id: string | number;
  /** The `id` of the participant that sends it. */
  from: string | number;
  /** The `id` of the participant that gets it. */
  to: string | number;
  at: Date | number;
  /** What it says, beside its line. */
  label?: string;
  /** `true` while it waits for an answer. */
  open?: boolean;
};

export type SequenceWork = {
  /** The `id` of the participant that is busy. */
  participant: string | number;
  start: Date | number;
  /** Without it, the work goes on until now. */
  end?: Date | number;
};

export type SequenceRow<Message extends SequenceMessage = SequenceMessage> = {
  message: Message;
  /** Where it starts, in rows. */
  top: number;
  /** How long nobody said a thing before it, in ms, when that is a gap. */
  silence?: number;
  from: SequenceParticipant;
  to: SequenceParticipant;
  /** The columns of both, in percent of the width. */
  fromPct: number;
  toPct: number;
  startPct: number;
  endPct: number;
  /** `true` when the line runs to the start. */
  backward: boolean;
  /** Where the text has room: after the line, before it, or on it. */
  side: "after" | "before" | "over";
};

/** A line down a column. `top` and `length` are in rows. */
export type SequenceBar = {
  key: string;
  pct: number;
  top: number;
  length: number;
  color?: SequenceParticipant["color"];
  /** `true` where it runs through a silence. */
  silent?: boolean;
};

export type SequenceLayout<Message extends SequenceMessage = SequenceMessage> =
  {
    rows: SequenceRow<Message>[];
    /** Where now is, or the end of the last row. */
    end: number;
    /** Where nobody said a thing for longer than `gapAfter`. */
    gaps: { key: string; top: number; silence: number }[];
    /** Each participant, from when it first takes part. */
    lives: SequenceBar[];
    works: SequenceBar[];
    /** What waits for an answer, from the message on. */
    waits: SequenceBar[];
  };

/** The height of a silence, in rows. */
export const GAP_ROWS: number;

/**
 * Give each message a row, in order. A message from or to somebody who isn't
 * in `participants` is left out.
 */
export function layoutMessages<Message extends SequenceMessage>(input: {
  participants: ReadonlyArray<SequenceParticipant>;
  messages: ReadonlyArray<Message>;
  work?: ReadonlyArray<SequenceWork>;
  now?: Date | number;
  /** In pixels. Decides whether a text has room beside its line. */
  minColumnWidth?: number;
  /** In ms. */
  gapAfter?: number;
}): SequenceLayout<Message>;
