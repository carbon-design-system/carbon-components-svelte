export type ScrollRegionOptions = {
  /** Off where the content has tab stops of its own. */
  enabled: boolean;
  label: string;
};

/**
 * Make a box a tab stop while its content is wider than it, so the arrow
 * keys can scroll it.
 */
export function scrollRegion(
  node: HTMLElement,
  options: ScrollRegionOptions,
): { update(options: ScrollRegionOptions): void; destroy(): void };
