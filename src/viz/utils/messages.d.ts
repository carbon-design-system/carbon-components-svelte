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
};

export type SequenceLayout<Message extends SequenceMessage = SequenceMessage> =
  {
    rows: SequenceRow<Message>[];
    /** Where now is, or the end of the last row. */
    end: number;
    /** Each participant, from when it first takes part. */
    lives: SequenceBar[];
    works: SequenceBar[];
    /** What waits for an answer, from the message on. */
    waits: SequenceBar[];
  };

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
}): SequenceLayout<Message>;
