import { render, screen } from "@testing-library/svelte";
import { openTooltips } from "../utils/open-tooltips";
import { describeTooltipEscape, pressEscape } from "../utils/tooltip-escape";
import { describeTooltipHover } from "../utils/tooltip-hover";
import ButtonEscape from "./Button.escape.test.svelte";
import ButtonInModal from "./ButtonInModal.test.svelte";

describe.each([
  { mode: "inline", portalTooltip: false },
  { mode: "portal", portalTooltip: true },
])("Button icon-only $mode", ({ portalTooltip }) => {
  function setup() {
    const onParentKeydown = vi.fn();
    render(ButtonEscape, { props: { portalTooltip, onParentKeydown } });
    const trigger = screen.getByTestId("button");
    const shown = () =>
      portalTooltip
        ? openTooltips().length === 1
        : trigger.classList.contains("bx--tooltip__trigger") &&
          trigger.classList.contains("bx--tooltip--visible");
    return {
      trigger,
      other: screen.getByLabelText("Other control"),
      shown,
      onParentKeydown,
    };
  }

  describeTooltipEscape("Button icon-only", setup);
  describeTooltipHover("Button icon-only", setup, { portal: portalTooltip });
});

describe("Button icon-only tooltip in a Modal", () => {
  it("hides the tooltip on the first Escape and closes the Modal on the second", async () => {
    vi.useFakeTimers();
    try {
      render(ButtonInModal, { props: { modalOpen: true } });
      const modal = document.querySelector(".bx--modal");
      const button = screen.getByTestId("btn-icon-modal");

      button.focus();
      await vi.advanceTimersByTimeAsync(0);
      expect(openTooltips()).toHaveLength(1);

      await pressEscape();
      expect(openTooltips()).toHaveLength(0);
      expect(modal).toHaveClass("is-visible");

      await pressEscape();
      expect(modal).not.toHaveClass("is-visible");
    } finally {
      vi.useRealTimers();
    }
  });
});
