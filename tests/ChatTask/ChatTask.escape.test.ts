import { render, screen } from "@testing-library/svelte";
import { openTooltips } from "../utils/open-tooltips";
import { describeTooltipEscape } from "../utils/tooltip-escape";
import { describeTooltipHover } from "../utils/tooltip-hover";
import ChatTaskEscape from "./ChatTask.escape.test.svelte";

const setup = () => {
  const onParentKeydown = vi.fn();
  render(ChatTaskEscape, { props: { onParentKeydown } });
  return {
    trigger: screen.getByRole("button", { name: "Pause" }),
    other: screen.getByLabelText("Other control"),
    shown: () =>
      openTooltips().some((tooltip) => tooltip.textContent === "Pause"),
    onParentKeydown,
  };
};

describeTooltipEscape("Icon-only ChatTask action", setup);
describeTooltipHover("Icon-only ChatTask action", setup);
