export type PressStripMark = {
  index: number;
  /** The middle of the mark, in percent of the strip. */
  x: number;
  /** The accessible name of the mark. */
  label: string;
};

export type PressStripOptions = {
  enabled: boolean;
  /** Matches the buttons of the marks. */
  selector: string;
  /** Called while a finger is on the strip, and with `null` when it leaves. */
  onHold: (mark: PressStripMark | null) => void;
  /** Called for a press that no button of a mark handles itself. */
  onPress: (index: number, event: Event) => void;
};

export function pressStrip(
  node: HTMLElement,
  options: PressStripOptions,
): {
  update: (options: PressStripOptions) => void;
  destroy: () => void;
};
