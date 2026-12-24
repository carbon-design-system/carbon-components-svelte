import { render, screen } from "@testing-library/svelte";
import { openTooltips } from "../utils/open-tooltips";
import { describeTooltipEscape } from "../utils/tooltip-escape";
import { describeTooltipHover } from "../utils/tooltip-hover";
import CopyInputEscape from "./CopyInput.escape.test.svelte";

function setup() {
  const onParentKeydown = vi.fn();
  render(CopyInputEscape, { props: { onParentKeydown } });
  return {
    trigger: screen.getByRole("button", { name: "Show value" }),
    other: screen.getByLabelText("Other control"),
    shown: () => openTooltips().length === 1,
    onParentKeydown,
  };
}

describeTooltipEscape("CopyInput reveal toggle", setup);
describeTooltipHover("CopyInput reveal toggle", setup);
