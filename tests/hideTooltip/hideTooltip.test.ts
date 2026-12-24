import { render, screen } from "@testing-library/svelte";
import { focusQuietly } from "../../src/utils/focus.js";
import { cssShowsTooltip } from "../utils/css-shows-tooltip";
import { openTooltips } from "../utils/open-tooltips";
import {
  advance,
  setupUser,
  useTransitionClock,
} from "../utils/transition-clock";
import HideTooltip from "./hideTooltip.test.svelte";

const cases = [
  { component: "copy", name: "Copy region" },
  { component: "password", name: "Show password" },
  { component: "password", name: "Show password", portalTooltip: true },
  { component: "toggle", name: "Add" },
  { component: "header", name: "Notifications" },
] as const;

/** Longer than any of these tooltips' enter delay. */
const ENTER = 300;
const user = setupUser();

const shownTooltips = () =>
  openTooltips().length +
  document.querySelectorAll(".bx--tooltip--visible").length;

useTransitionClock();

describe.each(cases)("hideTooltip on $component", (props) => {
  it("shows no tooltip on hover or focus and keeps the name", async () => {
    render(HideTooltip, { props });
    const trigger = screen.getByRole("button", { name: props.name });
    expect(trigger).not.toHaveClass("bx--tooltip__trigger");

    await user.hover(trigger);
    await advance(ENTER);
    expect(shownTooltips()).toBe(0);

    await user.unhover(trigger);
    trigger.focus();
    await advance(ENTER);
    expect(shownTooltips()).toBe(0);
  });
});

const toggled = [
  { component: "button", name: "Add" },
  { component: "button", name: "Add", portalTooltip: true },
  { component: "copy", name: "Copy region" },
  { component: "file", name: "Upload" },
  { component: "header", name: "Notifications" },
  { component: "password", name: "Show password" },
  { component: "search", name: "Search" },
] as const;

// As a trigger does that sets `hideTooltip` while its menu is open.
describe.each(toggled)(
  "hideTooltip turned off on $component, portalTooltip $portalTooltip",
  ({ name, ...props }) => {
    const setup = () => {
      const { rerender } = render(HideTooltip, {
        props: { ...props, hideTooltip: false },
      });
      const trigger = screen.getByRole("button", { name });
      return {
        trigger,
        hide: (hideTooltip: boolean) => rerender({ hideTooltip }),
        shown: () => openTooltips().length > 0 || cssShowsTooltip(trigger),
      };
    };

    it("stays closed under the pointer until it comes back", async () => {
      const { trigger, hide, shown } = setup();

      await user.hover(trigger);
      await advance(ENTER);
      expect(shown()).toBe(true);

      await hide(true);
      await hide(false);
      await advance(ENTER);
      expect(shown()).toBe(false);

      await user.unhover(trigger);
      await user.hover(trigger);
      await advance(ENTER);
      expect(shown()).toBe(true);
    });

    it("stays closed for focus that came back while it was on", async () => {
      const { trigger, hide, shown } = setup();

      await user.hover(trigger);
      await advance(ENTER);
      await hide(true);
      await user.unhover(trigger);
      focusQuietly(trigger);
      await hide(false);
      await advance(ENTER);

      expect(trigger).toHaveFocus();
      expect(shown()).toBe(false);
    });
  },
);

// Each component's own hover test (`describeTooltipHover`) shows its tooltip.
// This one proves the check above would see it.
it("still shows the tooltip without hideTooltip", async () => {
  render(HideTooltip, { props: { component: "copy", hideTooltip: false } });

  await user.hover(screen.getByRole("button", { name: "Copy region" }));
  await advance(ENTER);

  expect(shownTooltips()).toBe(1);
});
