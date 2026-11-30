import { screen } from "@testing-library/svelte";

/** Consumer attributes a component must forward to its root. */
export const probe = {
  class: "consumer-class",
  style: "margin: 7px",
  "data-testid": "consumer-attr",
};

/**
 * The element that took the consumer attributes is a `tag` that keeps its
 * own classes next to the consumer's.
 */
export function expectProbe(tag: string, ...ownClasses: string[]) {
  const root = screen.getByTestId(probe["data-testid"]);
  expect(root.tagName).toBe(tag.toUpperCase());
  expect(root).toHaveClass(probe.class, ...ownClasses);
  expect(root).toHaveStyle({ margin: "7px" });
  return root;
}
