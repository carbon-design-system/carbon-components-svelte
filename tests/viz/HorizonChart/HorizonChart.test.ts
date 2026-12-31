import { fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { joinSync } from "../../../src/viz/Chart/sync.js";
import { user } from "../../utils/user";
import HorizonChart from "./HorizonChart.test.svelte";

const slider = () => screen.getByRole("slider", { name: "Power" });
const plain = (text: string | null | undefined) => text?.replace(/\s/g, " ");
const tooltip = () => document.querySelector(".bx--viz-chart-tooltip");
const at = (hour: number) => Date.UTC(2026, 11, 14, hour);
const axisLabels = () =>
  Array.from(
    document.querySelectorAll(".bx--viz-axis__label[text-anchor='middle']"),
    (label) => ({
      x: Number(label.getAttribute("x")),
      text: label.textContent ?? "",
    }),
  );

describe("HorizonChart", () => {
  it("reads every series at each time with the keys, and selects one", async () => {
    const onselect = vi.fn();
    const onhover = vi.fn();
    render(HorizonChart, { onselect, onhover });

    slider().focus();
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(plain(slider().getAttribute("aria-valuetext"))).toMatch(
      /^Dec 14, 2026.* 7:00 AM: Press 80, Welder –$/,
    );
    expect(tooltip()).toHaveTextContent("Press");
    expect(onhover).toHaveBeenLastCalledWith({
      x: at(7),
      points: [
        { series: "Press", value: 80 },
        { series: "Welder", value: null },
      ],
    });
    await user.keyboard("{Enter}");
    expect(onselect).toHaveBeenCalledWith(
      expect.objectContaining({ x: at(7), originalEvent: expect.any(Event) }),
    );
    expect(screen.getByRole("status")).toHaveTextContent(String(at(7)));
    await user.keyboard("{Escape}");
    expect(tooltip()).toBeNull();
  });

  it("shows every time in the table, with a dash for a missing value", () => {
    render(HorizonChart, { options: { view: "table" } });

    const rows = Array.from(
      screen.getByRole("table").querySelectorAll("tbody tr"),
    ).map((row) => Array.from(row.children).map((cell) => cell.textContent));
    expect(rows.map(([, ...values]) => values)).toEqual([
      ["20", "5"],
      ["80", "–"],
      ["75", "–"],
    ]);
  });

  it("follows a chart with the same id and tells it the time under the pointer", async () => {
    render(HorizonChart, { options: { syncId: "day" } });
    const heard = vi.fn();
    const other = joinSync("day", heard);

    other.publish({ kind: "hover", x: at(8) - 60_000, shown: true });
    await tick();
    expect(tooltip()).toHaveTextContent("75");
    expect(heard).not.toHaveBeenCalled();

    const hit = document.querySelector(".bx--viz-horizon__hit") as SVGElement;
    vi.spyOn(hit, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 200, 60),
    );
    await fireEvent.pointerMove(hit, { clientX: 104, pointerType: "mouse" });
    expect(heard).toHaveBeenLastCalledWith(
      expect.objectContaining({ kind: "hover", x: at(7) }),
    );
    other.leave();
  });

  it("stands at the time of a linked chart where its own rows have a gap", async () => {
    const onhover = vi.fn();
    const row = (machine: string, hour: number) => ({
      machine,
      time: new Date(at(hour)),
      kw: hour,
    });
    render(HorizonChart, {
      onhover,
      options: { syncId: "gap" },
      data: [
        ...[6, 7, 8, 12, 13].map((hour) => row("Press", hour)),
        ...[6, 7, 8, 9, 12, 13].map((hour) => row("Welder", hour)),
      ],
    });
    const other = joinSync("gap", () => {});
    const ruler = () => {
      const x1 = document.querySelector(".bx--viz-ruler")?.getAttribute("x1");
      const track = document.querySelector(".bx--viz-horizon__track");
      return Number(x1) / Number(track?.getAttribute("width"));
    };

    other.publish({ kind: "hover", x: at(9), shown: true });
    await tick();
    expect(ruler()).toBeCloseTo(3 / 7);
    expect(tooltip()).toHaveTextContent(/Press\s*–\s*Welder\s*9/);

    other.publish({ kind: "hover", x: at(10), shown: true });
    await tick();
    expect(ruler()).toBeCloseTo(4 / 7);
    expect(tooltip()).toBeNull();
    expect(onhover).toHaveBeenLastCalledWith({
      x: at(10),
      points: [
        { series: "Press", value: null },
        { series: "Welder", value: null },
      ],
    });

    other.publish({ kind: "hover", x: null, shown: false });
    await tick();
    expect(document.querySelector(".bx--viz-ruler")).toBeNull();
    other.leave();
  });

  it("leaves room between long numbers below the plot", () => {
    render(HorizonChart, {
      options: {
        data: Array.from({ length: 48 }, (_, i) => ({
          machine: "Press",
          time: 1_797_235_200_000 + i * 600_000,
          kw: i % 9,
        })),
        width: 700,
      },
    });

    const labels = axisLabels();
    expect(labels.length).toBeGreaterThan(1);
    for (const [i, { x, text }] of labels.slice(1).entries()) {
      const width = text.length * 7.5;
      expect(x - labels[i].x).toBeGreaterThan(width);
    }
  });

  it("writes a number below zero with a minus sign", () => {
    render(HorizonChart, {
      options: {
        data: [-20, 0, 20].map((time) => ({ machine: "Press", time, kw: 1 })),
        width: 400,
      },
    });

    expect(axisLabels()[0].text).toBe("\u221220");
  });
});
