import { render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { user } from "../utils/user";
import SchedulerTest from "./Scheduler.test.svelte";

const block = (name: RegExp) => screen.getByRole("button", { name });
const held = () =>
  JSON.parse(screen.getByTestId("held").textContent ?? "null") as unknown;

describe("Scheduler", () => {
  it("is one tab stop, with arrow keys from block to block", async () => {
    render(SchedulerTest, { selectedId: "a" });

    await user.tab();
    expect(block(/^Bremen, Door 1, 09:00 to 10:00$/)).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(block(/^Kassel/)).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(block(/^Fulda/)).toHaveFocus();
    await user.tab();
    expect(block(/^After$/)).toHaveFocus();
  });

  it("leaves out a block without a time", () => {
    const item = { id: "a", row: 1, from: 540, to: 600, text: "Bremen" };
    render(SchedulerTest, {
      items: [item, { ...item, id: "b", from: Number.NaN, text: "Kassel" }],
    });

    expect(block(/^Bremen/)).toBeInTheDocument();
    expect(screen.queryByText("Kassel")).not.toBeInTheDocument();
  });

  it("moves a block with the keys and keeps the focus on it", async () => {
    const onmove = vi.fn();
    render(SchedulerTest, { onmove, selectedId: "a" });

    await user.tab();
    await user.keyboard("{Enter}{ArrowRight}");
    expect(held()).toEqual({ id: "a", row: 1, from: 570, to: 630 });
    // Kassel is at 11:00.
    await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}");
    expect(held()).toMatchObject({ from: 720 });
    // Over the broken and the cold door.
    await user.keyboard("{ArrowDown}");
    expect(held()).toMatchObject({ row: 4, from: 720 });
    expect(onmove).not.toHaveBeenCalled();

    await user.keyboard("{Enter}");
    await tick();
    expect(onmove.mock.calls).toEqual([
      [{ id: "a", row: 4, from: 720, to: 780 }],
    ]);
    expect(held()).toBeNull();
    expect(block(/^Bremen, Door 4, 12:00 to 13:00$/)).toHaveFocus();
  });

  it("puts a block back with Escape", async () => {
    const onmove = vi.fn();
    const onKeydown = vi.fn();
    const { container } = render(SchedulerTest, { onmove, selectedId: "a" });
    container.addEventListener("keydown", (event) => onKeydown(event.key));

    await user.tab();
    await user.keyboard("{Enter}{ArrowRight}{Escape}");
    expect(held()).toBeNull();
    expect(onmove).not.toHaveBeenCalled();
    expect(onKeydown).not.toHaveBeenCalledWith("Escape");
    expect(block(/^Bremen, Door 1, 09:00 to 10:00$/)).toHaveFocus();
  });

  it("selects one that can't move, and doesn't take it", async () => {
    const onselect = vi.fn();
    render(SchedulerTest, { onselect, selectedId: "c" });

    await user.tab();
    await user.keyboard("{Enter}");
    expect(onselect.mock.calls).toEqual([["c"]]);
    expect(held()).toBeNull();
    expect(block(/^Fulda/)).not.toHaveAccessibleDescription();
    expect(block(/^Bremen/)).toHaveAccessibleDescription("Press Enter to move");
  });

  it("shows a place that the page sets", async () => {
    render(SchedulerTest, { held: { id: "a", row: 4, from: 780 } });

    expect(block(/^Bremen, Door 4, 13:00 to 14:00$/)).toBeInTheDocument();
    await user.tab();
    await user.keyboard("{ArrowLeft}");
    expect(held()).toMatchObject({ row: 4, from: 750, to: 810 });
  });

  it("moves past a block that the page moved out of the way", async () => {
    const a = { id: "a", row: 1, from: 540, to: 600, text: "Bremen" };
    const b = { id: "b", row: 1, from: 660, to: 720, text: "Kassel" };
    const { rerender } = render(SchedulerTest, {
      items: [{ ...a, movable: true }, b],
    });
    await rerender({
      items: [
        { ...a, movable: true },
        { ...b, from: 720, to: 780 },
      ],
      held: { id: "a", row: 1, from: 660 },
    });

    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(held()).toMatchObject({ from: 720 });
  });

  it("keeps the times of a block that sticks out when it changes its row", async () => {
    render(SchedulerTest, {
      items: [
        { id: "a", row: 1, from: 930, to: 1010, text: "Bremen", movable: true },
      ],
    });

    await user.tab();
    await user.keyboard("{Enter}{ArrowDown}");
    expect(held()).toEqual({ id: "a", row: 4, from: 930, to: 1010 });
  });

  it("goes back only to its old place in a row that is off", async () => {
    render(SchedulerTest, {
      items: [
        { id: "a", row: 2, from: 540, to: 600, text: "Bremen", movable: true },
      ],
    });

    await user.tab();
    await user.keyboard("{Enter}{ArrowRight}");
    expect(held()).toMatchObject({ row: 2, from: 540 });
    await user.keyboard("{ArrowUp}{ArrowRight}");
    expect(held()).toMatchObject({ row: 1, from: 570 });
    await user.keyboard("{ArrowDown}");
    expect(held()).toMatchObject({ row: 2, from: 540 });
  });

  it("lets go of a block that leaves `items`", async () => {
    const other = { row: 1, from: 540, to: 600, movable: true };
    const { rerender } = render(SchedulerTest, {
      items: [
        { ...other, id: "a", text: "Bremen" },
        { ...other, id: "b", row: 4, text: "Kassel" },
      ],
      held: { id: "a", row: 1, from: 600 },
    });

    await rerender({ items: [{ ...other, id: "b", row: 4, text: "Kassel" }] });
    expect(held()).toBeNull();
  });

  it("shows a place whose block comes later, and others can be taken till then", async () => {
    const items = [
      { id: "b", row: 4, from: 540, to: 600, text: "Kassel", movable: true },
    ];
    const place = { id: "a", row: 1, from: 720 };
    const { rerender } = render(SchedulerTest, { items, held: place });

    await rerender({
      items: [
        ...items,
        { id: "a", row: 4, from: 660, to: 720, text: "Bremen", movable: true },
      ],
    });
    expect(block(/^Bremen, Door 1, 12:00 to 13:00$/)).toBeInTheDocument();

    await rerender({ items, held: place });
    await rerender({ held: { ...place, id: "c" } });
    await user.tab();
    await user.keyboard("{Enter}");
    expect(held()).toMatchObject({ id: "b" });
  });
});
