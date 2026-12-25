/** What the choice of a month needs from the calendar around it. */
export interface MonthSelectHost {
  container: HTMLElement;
  now(): Date;
  bounds(): { min?: Date; max?: Date };
  /** The first month on show, as `year * 12 + month`. */
  shownMonth(): number;
  /** The short names of the twelve months. */
  monthNames(): readonly string[];
  /** "December 2026", in the calendar's locale. */
  monthTitle(date: Date): string;
  isRtl(): boolean;
  /** Names the arrows by where they go. Without a name, an arrow is off. */
  setArrows(names: { previous?: string; next?: string }): void;
  announce(text: string): void;
  redraw(): void;
  showMonth(month: number): void;
  /** Focuses the first day of `month` that takes focus, if there is one. */
  focusMonth(month: number): boolean;
}

export interface MonthSelect {
  /** Takes the place of the days while a month is chosen. */
  grid: HTMLElement;
  readonly choosing: boolean;
  buildHeading(index: number): HTMLButtonElement;
  render(): void;
  /** Goes to the next or previous year or years. `false` for the days. */
  step(direction: -1 | 1): boolean;
  /** Goes back to the days. */
  close(): void;
  press(target: EventTarget | null): void;
  handleKeydown(event: KeyboardEvent): void;
}

/**
 * The heading as a button that opens the twelve months of a year, and from
 * there twelve years.
 */
export function createMonthSelect(host: MonthSelectHost): MonthSelect;
