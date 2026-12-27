/** A link of a `HeaderNav` that is in its "More" menu. */
export type HeaderNavOverflowLink = {
  /** The link that is hidden in the list. */
  node: HTMLAnchorElement;
  href: string | undefined;
  target: string | undefined;
  text: string;
  label: string | undefined;
  count: string | undefined;
};

export function headerNavFit(
  list: HTMLUListElement,
  onOverflow: (links: HeaderNavOverflowLink[]) => void,
): { destroy: () => void };
