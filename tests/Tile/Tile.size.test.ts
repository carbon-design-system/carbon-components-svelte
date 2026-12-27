import { render, screen } from "@testing-library/svelte";
import TileGroupSize from "./Tile.groupSize.test.svelte";

const tileOf = (text: string) => screen.getByText(text).closest(".bx--tile");

test.each(["Selectable", "Radio"])(
  "%s tiles follow the group's size after mount",
  async (kind) => {
    const { rerender } = render(TileGroupSize);
    expect(tileOf(`${kind} inherits`)).not.toHaveClass("bx--tile--sm");

    await rerender({ size: "sm" });
    expect(tileOf(`${kind} inherits`)).toHaveClass("bx--tile--sm");
    expect(tileOf(`${kind} own`)).not.toHaveClass("bx--tile--sm");

    await rerender({ size: undefined });
    expect(tileOf(`${kind} inherits`)).not.toHaveClass("bx--tile--sm");
  },
);
