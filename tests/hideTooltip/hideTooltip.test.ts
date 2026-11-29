import { render, screen } from "@testing-library/svelte";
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

// Each component's own hover test (`describeTooltipHover`) shows its tooltip.
// This one proves the check above would see it.
it("still shows the tooltip without hideTooltip", async () => {
  render(HideTooltip, { props: { component: "copy", hideTooltip: false } });

  await user.hover(screen.getByRole("button", { name: "Copy region" }));
  await advance(ENTER);

  expect(shownTooltips()).toBe(1);
});
