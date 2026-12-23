export type PageTableHeadState = {
  /** Whether the table is no wider than the element around it. */
  fits: boolean;
  /** Whether this browser can stick the header of this table to the page. */
  sticks: boolean;
  /** Whether rows scroll under the header now. */
  stuck: boolean;
};

export type PageTableHeadOptions = {
  enabled: boolean;
  onChange: (state: PageTableHeadState) => void;
};

/**
 * Svelte action for the element around a `table`: stick the table's header
 * to whatever scrolls the page, below the UI Shell `Header` and the sticky
 * bars above it.
 */
export function pageTableHead(
  content: HTMLElement,
  options: PageTableHeadOptions,
): { update: (options: PageTableHeadOptions) => void; destroy: () => void };
