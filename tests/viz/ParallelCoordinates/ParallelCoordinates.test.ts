import { fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { user } from "../../utils/user";
import ParallelCoordinates from "./ParallelCoordinates.test.svelte";

const slider = () => screen.getByRole("slider", { name: "Carriers" });
const end = (name: string) => screen.getByRole("slider", { name });
const said = (element = slider()) => element.getAttribute("aria-valuetext");
const names = () =>
  Array.from(screen.getByRole("table").querySelectorAll("tbody tr")).map(
    (row) => row.firstElementChild?.textContent?.trim(),
  );

describe("ParallelCoordinates", () => {
  it("goes through the rows, and says every measure", async () => {
    const onhover = vi.fn();
    render(ParallelCoordinates, { onhover });
    expect(said()).toBe("4 rows, 2 measures.");

    slider().focus();
    await user.keyboard("{ArrowRight}");
    expect(said()).toBe("Halden: Price 18, Days 2");
    expect(onhover).toHaveBeenLastCalledWith({
      index: 0,
      label: "Halden",
      series: "Road",
      datum: { carrier: "Halden", kind: "Road", price: 18, days: 2 },
    });
    await user.keyboard("{End}");
    expect(said()).toBe("Skagen: Price 4, Days –");
  });

  it("selects a row with Enter when `selectable`", async () => {
    const onselect = vi.fn();
    render(ParallelCoordinates, { onselect, options: { selectable: true } });
    slider().focus();
    await user.keyboard("{ArrowRight}{ArrowRight}{Enter}");
    expect(onselect).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("selected")).toHaveTextContent("1");
    expect(said()).toBe("Alpina: Price 12, Days 5, selected");
  });

  it("has no ends of ranges unless `brushable`", () => {
    render(ParallelCoordinates);
    expect(screen.getAllByRole("slider")).toHaveLength(1);
  });

  it("sets a range with the keys, and clears it with Escape", async () => {
    const onbrush = vi.fn();
    render(ParallelCoordinates, { onbrush, options: { brushable: true } });
    const highest = end("Price, highest");
    expect(said(highest)).toBe("20.0");

    highest.focus();
    await user.keyboard("{PageDown}{PageDown}{PageDown}{PageDown}");
    expect(said(highest)).toBe("12.0. 3 of 4 rows in range.");
    expect(onbrush).toHaveBeenLastCalledWith({
      brushes: { price: [0, 12] },
      data: [
        expect.objectContaining({ carrier: "Alpina" }),
        expect.objectContaining({ carrier: "Boreal" }),
        expect.objectContaining({ carrier: "Skagen" }),
      ],
    });
    await user.keyboard("{ArrowDown}");
    expect(said(highest)).toBe("11.8. 2 of 4 rows in range.");

    await user.keyboard("{Escape}");
    expect(said(highest)).toBe("20.0");
    expect(onbrush).toHaveBeenLastCalledWith({
      brushes: {},
      data: expect.objectContaining({ length: 4 }),
    });
  });

  it("moves an end with Home and End as far as the other one", async () => {
    render(ParallelCoordinates, {
      brushes: { price: [5, 10] },
      options: { brushable: true },
    });
    const [low, high] = [end("Price, lowest"), end("Price, highest")];
    low.focus();
    await user.keyboard("{End}");
    expect(low).toHaveAttribute("aria-valuenow", "10");
    expect(high).toHaveAttribute("aria-valuenow", "10");
    await user.keyboard("{Home}");
    expect(low).toHaveAttribute("aria-valuenow", "0");
    high.focus();
    await user.keyboard("{End}{Home}");
    expect(high).toHaveAttribute("aria-valuenow", "0");
  });

  it("shows the value of an end while the keys are in it", async () => {
    const value = () =>
      document.querySelector(".bx--viz-parallel__value")?.textContent?.trim();
    render(ParallelCoordinates, { options: { brushable: true } });
    expect(value()).toBeUndefined();
    end("Price, highest").focus();
    await user.keyboard("{ArrowDown}");
    expect(value()).toBe("19.8");
    slider().focus();
    await tick();
    expect(value()).toBeUndefined();
  });

  it("goes through and lists only the rows in every range", () => {
    render(ParallelCoordinates, {
      brushes: { price: [0, 12], days: [4, 10] },
      options: { view: "table" },
    });
    // A row without a value isn't in a range of it.
    expect(names()).toEqual(["Alpina", "Boreal"]);
    expect(screen.getAllByRole("columnheader")).toHaveLength(4);
  });

  it("says how many rows are in range", () => {
    render(ParallelCoordinates, { brushes: { price: [10, 20] } });
    expect(said()).toBe("4 rows, 2 measures. 2 of 4 rows in range.");
  });

  it("leaves a hidden series out", async () => {
    render(ParallelCoordinates);
    await user.click(screen.getByRole("button", { name: /Sea/ }));
    expect(said()).toBe("2 rows, 2 measures.");
  });

  it("clears a range on a press of its axis", async () => {
    const onbrush = vi.fn();
    render(ParallelCoordinates, {
      onbrush,
      brushes: { price: [0, 12] },
      options: { brushable: true },
    });
    const [strip] = document.querySelectorAll(".bx--viz-parallel__strip");
    await fireEvent.pointerDown(strip, { button: 0, clientY: 150 });
    await fireEvent.pointerUp(strip);
    expect(onbrush).toHaveBeenCalledWith({
      brushes: {},
      data: expect.objectContaining({ length: 4 }),
    });
  });
});
