import { fireEvent, render, screen } from "@testing-library/svelte";
import { user } from "../../utils/user";
import ChordDiagram from "./ChordDiagram.test.svelte";

const slider = () => screen.getByRole("slider", { name: "Pallets" });
const said = () => slider().getAttribute("aria-valuetext");
const ribbons = () =>
  Array.from(document.querySelectorAll(".bx--viz-flow__link"));
const names = () =>
  Array.from(document.querySelectorAll("g > .bx--viz-flow__name")).map((name) =>
    name.textContent?.trim(),
  );

describe("ChordDiagram", () => {
  it("goes around the names, with what each sends", async () => {
    const onhover = vi.fn();
    render(ChordDiagram, { onhover });
    expect(slider()).toHaveAccessibleDescription(
      "3 names, 3 links. Largest: Turin to Lyon, 6.",
    );

    slider().focus();
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(said()).toBe("Lyon: 4. From Turin 6. To Turin 3, Porto 1");
    expect(onhover.mock.lastCall?.[0]).toEqual({
      kind: "name",
      name: "Lyon",
      sent: 4,
      received: 6,
    });
  });

  it("lights one ribbon under the pointer, with both directions", async () => {
    const onhover = vi.fn();
    render(ChordDiagram, { onhover });

    await fireEvent.mouseMove(ribbons()[0]);
    expect(onhover.mock.lastCall?.[0]).toEqual({
      kind: "link",
      source: "Turin",
      target: "Lyon",
      forward: 6,
      backward: 3,
      rows: [
        { from: "Turin", to: "Lyon", n: 6 },
        { from: "Lyon", to: "Turin", n: 3 },
      ],
    });
    expect(
      ribbons().map((path) =>
        path.classList.contains("bx--viz-flow__link--active"),
      ),
    ).toEqual([true, false]);
  });

  it("puts the names in `order`, and those it doesn't have after them", () => {
    render(ChordDiagram, { options: { order: ["Porto", "Lyon"] } });
    expect(names()).toEqual(["Porto0", "Lyon4", "Turin6"]);
  });

  it("selects a name with Enter when `selectable`", async () => {
    const onselect = vi.fn();
    render(ChordDiagram, { options: { selectable: true }, onselect });
    slider().focus();
    await user.keyboard("{ArrowRight}{ArrowRight}{Enter}");

    expect(onselect.mock.lastCall?.[0]).toMatchObject({
      name: "Lyon",
      links: [
        { source: "Turin", target: "Lyon" },
        { source: "Lyon", target: "Porto" },
      ],
    });
    expect(screen.getByTestId("selected")).toHaveTextContent("Lyon");
    expect(said()).toMatch(/^Lyon: 4, selected\./);
  });

  it("has a table of what each sends to the others", () => {
    render(ChordDiagram, { options: { view: "table" } });
    expect(
      screen
        .getAllByRole("row")
        .map((row) =>
          Array.from(row.children).map((cell) => cell.textContent?.trim()),
        ),
    ).toEqual([
      ["From / to", "Turin", "Lyon", "Porto", "Sends"],
      ["Turin", "", "6", "", "6"],
      ["Lyon", "3", "", "1", "4"],
      ["Porto", "", "", "", "0"],
    ]);
  });
});
