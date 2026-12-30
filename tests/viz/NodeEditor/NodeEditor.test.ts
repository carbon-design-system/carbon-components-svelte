import { fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { user } from "../../utils/user";
import NodeEditor from "./NodeEditor.test.svelte";

const stage = () => screen.getByRole("listbox", { name: "Steps" });
const at = () =>
  document
    .getElementById(stage().getAttribute("aria-activedescendant") ?? "")
    ?.textContent?.trim();
const textOf = (id: string) => screen.getByTestId(id).textContent;
const press = (name: string) =>
  user.click(screen.getByRole("button", { name }));
const PLACES = "ask 0,96 budget 224,96 lead 448,0 order 448,192";
const LINKS = "ask->budget budget->lead budget->order";

/** Without a layout the stage is at 0, 0. */
async function drag(
  from: [x: number, y: number],
  to: [x: number, y: number],
  init: MouseEventInit = {},
  end = "pointerUp" as "pointerUp" | "pointerCancel",
) {
  const world = document.querySelector<HTMLElement>(".bx--viz-canvas__world")
    ?.style.transform;
  const [tx, ty, k] = world?.match(/-?[\d.]+/g)?.map(Number) ?? [];
  const spot = ([x, y]: [number, number]) => ({
    clientX: x * k + tx,
    clientY: y * k + ty,
    pointerId: 1,
    button: 0,
    ...init,
  });
  await fireEvent.pointerDown(stage(), spot(from));
  await fireEvent.pointerMove(stage(), spot(to));
  await fireEvent[end](stage(), spot(to));
  await fireEvent.click(stage(), spot(to));
}

describe("NodeEditor", () => {
  it("goes through the nodes and along their links", async () => {
    render(NodeEditor);
    stage().focus();
    await tick();
    expect(at()).toBe("Ask To In the budget?");

    await user.keyboard("{ArrowDown}");
    expect(at()).toBe(
      "In the budget? From Ask. To Lead approves, No; Order, Yes",
    );
    await user.keyboard("{ArrowRight}");
    expect(at()).toBe("Link No, In the budget? to Lead approves");
    await user.keyboard(" {ArrowRight} ");
    expect(textOf("selected")).toBe("lead budget->lead");
  });

  it("moves nodes on the grid, as one edit that undo takes back", async () => {
    const onchange = vi.fn();
    render(NodeEditor, { onchange });
    await drag([80, 120], [101, 141]);
    expect(textOf("places")).toBe(PLACES.replace("0,96", "24,120"));
    expect(textOf("selected")).toBe("ask");
    expect(onchange).toHaveBeenCalledOnce();

    // Those that are selected go along.
    await fireEvent.click(stage());
    await drag([200, 80], [500, 280], { shiftKey: true });
    expect(textOf("selected")).toBe("budget order");
    await drag([500, 200], [508, 200]);
    const moved = "ask 24,120 budget 232,96 lead 448,0 order 456,192";
    expect(textOf("places")).toBe(moved);

    await press("Undo");
    await press("Undo");
    expect(textOf("places")).toBe(PLACES);
    await press("Redo");
    await press("Redo");
    expect(textOf("places")).toBe(moved);
  });

  it("drops a drag that is canceled", async () => {
    render(NodeEditor);
    await drag([80, 120], [180, 220], {}, "pointerCancel");
    expect(textOf("places")).toBe(PLACES);

    const spot = { clientX: 60, clientY: 200, pointerId: 1, button: 0 };
    await fireEvent.pointerDown(stage(), spot);
    await fireEvent.pointerMove(stage(), { ...spot, clientX: 160 });
    await fireEvent.keyDown(stage(), { key: "Escape" });
    await fireEvent.pointerUp(stage(), spot);
    expect(textOf("places")).toBe(PLACES);
  });

  it("links from a port to a node, unless it is refused", async () => {
    const onconnect = vi.fn();
    const { rerender } = render(NodeEditor, { onconnect });
    await drag([160, 120], [500, 200]);
    expect(onconnect.mock.calls[0][0].detail).toEqual({
      source: "ask",
      target: "order",
    });
    expect(textOf("links")).toBe(`${LINKS} ask->order`);

    // Already there, its own node, and nothing.
    await drag([160, 120], [300, 120]);
    await drag([160, 120], [80, 120]);
    await drag([160, 120], [300, 300]);
    expect(onconnect).toHaveBeenCalledOnce();

    await rerender({ onconnect: (event: Event) => event.preventDefault() });
    await drag([608, 24], [500, 200]);
    expect(textOf("links")).toBe(`${LINKS} ask->order`);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Lead approves can't be linked to Order",
    );
  });

  it("links with the keys, from each port in turn", async () => {
    render(NodeEditor, {
      options: {
        ports: () => [
          { id: "in", kind: "in", side: "left" },
          { id: "good", kind: "out", side: "right", label: "Good" },
          { id: "bad", kind: "out", side: "right", label: "Bad" },
        ],
      },
      links: [],
    });
    stage().focus();
    await user.keyboard("{Home}c");
    expect(screen.getByRole("status")).toHaveTextContent("Link from Ask, Good");
    await user.keyboard("c");
    expect(screen.getByRole("status")).toHaveTextContent("Link from Ask, Bad");
    await user.keyboard("{ArrowRight}{ArrowRight}{Enter}");
    expect(textOf("links")).toBe("ask->lead");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Linked Ask to Lead approves",
    );
    await user.keyboard("c{Escape}{ArrowDown}{Enter}");
    expect(textOf("links")).toBe("ask->lead");
  });

  it("names a link by its port when it has no name", () => {
    render(NodeEditor, {
      options: {
        ports: () => [
          { id: "in", kind: "in", side: "left" },
          { id: "good", kind: "out", side: "right", label: "Good" },
          { id: "bad", kind: "out", side: "right", label: "Bad" },
        ],
        sourcePort: "way",
      },
      links: [
        { from: "ask", to: "budget", way: "bad" },
        { from: "ask", to: "lead", way: "bad", when: "Late" },
      ],
    });
    const names = [...document.querySelectorAll("svg text")];
    expect(names.map((name) => name.textContent)).toEqual(["Bad", "Late"]);
    expect(
      screen.getByRole("option", { name: "Link Bad, Ask to In the budget?" }),
    ).toBeInTheDocument();
  });

  it("goes to where a link started when it is removed", async () => {
    render(NodeEditor);
    stage().focus();
    await user.keyboard("{Home}{ArrowDown}{ArrowRight}{Delete}");
    expect(textOf("links")).toBe("ask->budget budget->order");
    expect(at()).toMatch(/^In the budget\?/);
    expect(screen.getByRole("status")).toHaveTextContent("Removed 1 link");
  });

  it("removes a node with its links, and undo keeps later changes", async () => {
    const onremove = vi.fn();
    render(NodeEditor, { onremove });
    stage().focus();
    await user.keyboard("{Home}{ArrowDown}{Delete}");
    expect(textOf("links")).toBe("");
    expect(textOf("places")).not.toContain("budget");
    expect(onremove.mock.calls[0][0].detail.links).toHaveLength(3);
    expect(at()).toBe("Lead approves");

    await press("Finish");
    await press("Undo");
    expect(textOf("places")).toBe(PLACES);
    expect(textOf("links")).toBe(LINKS);
    expect(textOf("states")).toBe("done new done done");
    // The button is off now, which would lose the focus.
    expect(stage()).toHaveFocus();
  });

  it("asks before it removes", async () => {
    render(NodeEditor, {
      onremove: (event: Event) => event.preventDefault(),
    });
    stage().focus();
    await user.keyboard("{Home}{Backspace}");
    expect(textOf("places")).toBe(PLACES);
  });

  it("nudges with the keys, as one edit", async () => {
    render(NodeEditor);
    stage().focus();
    await user.keyboard("{Home}{Shift>}{ArrowRight}{ArrowRight}{ArrowDown}");
    await user.keyboard("{/Shift}");
    expect(textOf("places")).toBe(PLACES.replace("0,96", "16,104"));
    expect(screen.getByRole("status")).toHaveTextContent("Moved to 16, 104");
    await user.keyboard("{Meta>}z{/Meta}");
    expect(textOf("places")).toBe(PLACES);
  });

  it("adds a node at a free place, and arranges", async () => {
    const onchange = vi.fn();
    render(NodeEditor, { onchange });
    await press("Add");
    expect(textOf("links")).toBe(`${LINKS} lead->bids`);
    expect(textOf("places")).toMatch(/bids \d+,\d+$/);
    expect(textOf("selected")).toBe("bids");
    await press("Arrange");
    expect(textOf("places")).not.toContain(PLACES);
    await press("Undo");
    await press("Undo");
    expect(textOf("places")).toBe(PLACES);
    expect(onchange.mock.calls.map(([{ type }]) => type)).toEqual([
      "add",
      "arrange",
      "undo",
      "undo",
    ]);
  });

  it("forgets the edits of another graph", async () => {
    const { rerender } = render(NodeEditor);
    await drag([80, 120], [120, 120]);
    expect(screen.getByRole("button", { name: "Undo" })).toBeEnabled();
    await rerender({
      nodes: [{ id: "new", name: "New", state: "new", x: 0, y: 0 }],
      links: [],
    });
    await tick();
    expect(screen.getByRole("button", { name: "Undo" })).toBeDisabled();
  });

  it("only shows and selects when it is readonly", async () => {
    render(NodeEditor, { options: { readonly: true } });
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
    await drag([80, 120], [180, 220]);
    stage().focus();
    await user.keyboard("{Home}{Enter}{Delete}{Shift>}{ArrowDown}{/Shift}");
    expect(textOf("places")).toBe(PLACES);
    expect(textOf("selected")).toBe("ask");
  });

  it("draws the node slot with its row", () => {
    render(NodeEditor, { hasSlot: true });
    expect(screen.getAllByText("new")).toHaveLength(4);
  });
});
