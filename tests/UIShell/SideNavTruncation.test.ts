import { render, screen } from "@testing-library/svelte";
import { user } from "../utils/user";
import SideNavTruncation from "./SideNavTruncation.test.svelte";

const TEXT = "A very long label that should be truncated";

const rows = [
  {
    name: "SideNavLink",
    testId: "link",
    textSelector: ".bx--side-nav__link-text",
  },
  {
    name: "SideNavMenuItem",
    testId: "menu-item",
    textSelector: ".bx--side-nav__link-text",
  },
  {
    name: "SideNavMenu",
    testId: "menu",
    textSelector: ".bx--side-nav__submenu-title",
  },
] as const;

/** Renders the row with a 100px label in `offsetWidth` px; returns its trigger. */
function setup(
  { testId, textSelector }: (typeof rows)[number],
  offsetWidth: number,
  title?: string,
) {
  render(SideNavTruncation, { text: TEXT, title });
  const row = screen.getByTestId(testId);
  const label = row.querySelector(textSelector);
  assert(label);
  Object.defineProperties(label, {
    offsetWidth: { value: offsetWidth },
    scrollWidth: { value: 100 },
  });
  const trigger = row.querySelector("a, button");
  assert(trigger);
  return trigger;
}

describe("SideNav truncated label title", () => {
  it.each(rows)(
    "$name: sets title to the full text once the label is truncated and hovered",
    async (row) => {
      const trigger = setup(row, 10);
      expect(trigger).not.toHaveAttribute("title");

      await user.hover(trigger);
      expect(trigger).toHaveAttribute("title", TEXT);
    },
  );

  it.each(rows)(
    "$name: has no title once hovered when the label fits",
    async (row) => {
      const trigger = setup(row, 100);

      await user.hover(trigger);
      expect(trigger).not.toHaveAttribute("title");
    },
  );

  it.each(rows)(
    "$name: a consumer title wins even when the label is truncated",
    async (row) => {
      const trigger = setup(row, 10, "Custom title");
      expect(trigger).toHaveAttribute("title", "Custom title");

      await user.hover(trigger);
      expect(trigger).toHaveAttribute("title", "Custom title");
    },
  );
});
