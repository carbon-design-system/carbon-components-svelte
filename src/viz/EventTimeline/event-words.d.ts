export type EventWords = {
  /** The headers of the CSV file. `label` also names an event without a kind. */
  kind: string;
  label: string;
  time: string;
  /** A mark that stands for several events. */
  events: (count: string) => string;
  /** The events that a tooltip has no room for. */
  more: (count: string) => string;
};

export const EVENT_WORDS: EventWords;
