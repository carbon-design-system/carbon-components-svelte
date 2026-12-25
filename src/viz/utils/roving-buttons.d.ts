export type RovingButtonsOptions = {
  enabled: boolean;
  selector: string;
  orientation: "horizontal" | "vertical" | "both" | "grid";
  getActiveIndex: () => number;
  onMove: (index: number) => void;
};

/**
 * Arrow keys across the marks of a graphic that can be picked, with one tab
 * stop. A graphic that isn't `enabled` adds no listeners.
 */
export function rovingButtons(
  node: HTMLElement,
  options: RovingButtonsOptions,
): {
  update: (options: RovingButtonsOptions) => void;
  destroy: () => void;
};
