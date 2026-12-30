import { fireEvent, render, screen } from "@testing-library/svelte";
import { joinSync } from "../../../src/viz/Chart/sync.js";
import { rect } from "../../utils/rect";
import { user } from "../../utils/user";
import ChartSync from "./ChartSync.test.svelte";

const traffic = () => screen.getByRole("slider", { name: "Traffic" });

describe("Chart syncId", () => {
  it("shows one crosshair across charts that share an id", async () => {
    const onhoverB = vi.fn();
    render(ChartSync, { onhoverB });

    traffic().focus();
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(screen.getByTestId("ruler-a")).toBeInTheDocument();
    expect(screen.getByTestId("ruler-b")).toBeInTheDocument();
    expect(screen.queryByTestId("ruler-c")).toBeNull();
    expect(onhoverB).toHaveBeenLastCalledWith(
      expect.objectContaining({ x: 1 }),
    );

    await user.keyboard("{Escape}");
    expect(screen.queryByTestId("ruler-a")).toBeNull();
    expect(screen.queryByTestId("ruler-b")).toBeNull();
  });

  it("keeps the ruler at the shared x across a gap without showing a point", async () => {
    const dataA = Array.from({ length: 9 }, (_, day) => ({ day, value: day }));
    const dataB = dataA.filter(({ day }) => day < 3 || day > 5);
    const onhoverB = vi.fn();
    render(ChartSync, { dataA, dataB, onhoverB });

    traffic().focus();
    await user.keyboard("{ArrowRight}".repeat(5));

    expect(onhoverB).toHaveBeenLastCalledWith({ x: 4, points: [] });
    expect(screen.getByTestId("ruler-b").getAttribute("x1")).toBe(
      screen.getByTestId("ruler-a").getAttribute("x1"),
    );
    expect(screen.getByTestId("line-b").querySelector("circle")).toBeNull();
    expect(screen.getByTestId("area-b").querySelector("circle")).toBeNull();
    expect(screen.getByTestId("readout-b")).toHaveTextContent("No sample");
    expect(screen.queryByTestId("tooltip-b")).toBeNull();

    await user.keyboard("{ArrowRight}");
    expect(onhoverB).toHaveBeenLastCalledWith({ x: 5, points: [] });
    expect(screen.getByTestId("ruler-b").getAttribute("x1")).toBe(
      screen.getByTestId("ruler-a").getAttribute("x1"),
    );
    expect(screen.queryByTestId("tooltip-b")).toBeNull();

    await user.keyboard("{ArrowRight}");
    expect(onhoverB).toHaveBeenLastCalledWith({
      x: 6,
      points: [expect.objectContaining({ y: 6 })],
    });
    expect(screen.getByTestId("tooltip-b")).toBeInTheDocument();
    expect(screen.getByTestId("readout-b")).toHaveTextContent("6");
  });

  it("shows a nearby time sample and keeps the shared time during data updates", async () => {
    const time = (minute: number) =>
      new Date(Date.UTC(2026, 0, 1) + minute * 60_000);
    const dataA = [0, 1, 2, 3, 4, 5].map((minute) => ({
      day: time(minute),
      value: minute,
    }));
    const dataB = [0, 0.5, 1.5, 2.5, 3.5, 4.5, 5].map((minute) => ({
      day: time(minute),
      value: minute,
    }));
    const x = +time(2);
    const onhoverB = vi.fn();
    const onSync = vi.fn();
    const { leave } = joinSync("ops", onSync);
    onTestFinished(leave);
    const { rerender } = render(ChartSync, { dataA, dataB, onhoverB });

    traffic().focus();
    await user.keyboard("{ArrowRight}".repeat(3));

    expect(onhoverB).toHaveBeenLastCalledWith({
      x,
      points: [expect.objectContaining({ datum: dataB[2], y: 1.5 })],
    });
    const ruler = screen.getByTestId("ruler-b").getAttribute("x1");
    expect(ruler).toBe(screen.getByTestId("ruler-a").getAttribute("x1"));
    const sample = screen.getByTestId("line-b").querySelector("circle");
    assert(sample);
    const areaSample = screen.getByTestId("area-b").querySelector("circle");
    assert(areaSample);
    expect(areaSample.getAttribute("cx")).toBe(sample.getAttribute("cx"));
    expect(Number(sample.getAttribute("cx"))).toBeLessThan(Number(ruler));
    expect(screen.getByTestId("tooltip-b")).toHaveTextContent("1.5");
    onSync.mockClear();

    await rerender({
      dataB: [
        ...dataB.slice(0, 3),
        { day: time(2), value: null },
        ...dataB.slice(3),
      ],
    });
    expect(onhoverB).toHaveBeenLastCalledWith({ x, points: [] });
    expect(screen.getByTestId("ruler-b").getAttribute("x1")).toBe(ruler);
    expect(screen.queryByTestId("tooltip-b")).toBeNull();

    await rerender({ dataB });
    expect(onhoverB).toHaveBeenLastCalledWith({
      x,
      points: [expect.objectContaining({ datum: dataB[2], y: 1.5 })],
    });
    expect(onSync).not.toHaveBeenCalled();

    screen.getByRole("slider", { name: "Errors" }).focus();
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(onSync).toHaveBeenLastCalledWith(
      expect.objectContaining({ kind: "hover", x: +dataB[1].day }),
    );
  });

  it("includes nearby samples only from visible series", async () => {
    const dataA = Array.from({ length: 9 }, (_, day) => ({ day, value: day }));
    const group = (series: string, days: number[]) =>
      days.map((day) => ({ day, series, value: day }));
    const dataB = [
      ...group("Missing", [0, 1, 2, 6, 7, 8]),
      ...group("Slower", [0, 3, 6, 8]),
      ...group("Hidden", [0, 2, 4, 6, 8]),
    ];
    const onhoverB = vi.fn();
    const { rerender } = render(ChartSync, {
      dataA,
      dataB,
      onhoverB,
      seriesB: "series",
      hiddenB: ["Hidden"],
    });

    traffic().focus();
    await user.keyboard("{ArrowRight}".repeat(5));
    expect(onhoverB).toHaveBeenLastCalledWith({
      x: 4,
      points: [expect.objectContaining({ series: "Slower", y: 3 })],
    });

    await rerender({ hiddenB: ["Slower"] });
    expect(onhoverB).toHaveBeenLastCalledWith({
      x: 4,
      points: [expect.objectContaining({ series: "Hidden", y: 4 })],
    });
  });

  it("leaves the channel when the id goes away", async () => {
    const { rerender } = render(ChartSync);

    // An empty id, because `undefined` would fall back to the fixture default.
    await rerender({ syncB: "" });
    traffic().focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByTestId("ruler-a")).toBeInTheDocument();
    expect(screen.queryByTestId("ruler-b")).toBeNull();
  });

  it("a follower's tooltip waits with the source's and shows with it", async () => {
    render(ChartSync);
    const svg = traffic().parentElement?.querySelector("svg");
    assert(svg);
    svg.getBoundingClientRect = () => rect({ width: 400, height: 288 });
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

    // In and out before the delay: neither tooltip, on either chart.
    await fireEvent.pointerMove(svg, { clientX: 200, clientY: 100 });
    await wait(30);
    expect(screen.getByTestId("ruler-b")).toBeInTheDocument();
    expect(screen.queryByTestId("tooltip-a")).toBeNull();
    expect(screen.queryByTestId("tooltip-b")).toBeNull();
    await fireEvent.pointerLeave(svg);
    await wait(120);
    expect(screen.queryByTestId("tooltip-a")).toBeNull();
    expect(screen.queryByTestId("tooltip-b")).toBeNull();

    // A pointer that rests: both show once the source's delay has passed.
    await fireEvent.pointerMove(svg, { clientX: 200, clientY: 100 });
    await wait(30);
    expect(screen.queryByTestId("tooltip-b")).toBeNull();
    await wait(120);
    expect(screen.getByTestId("tooltip-a")).toBeInTheDocument();
    expect(screen.getByTestId("tooltip-b")).toBeInTheDocument();
  });

  it("shares a selection and a brush only when asked, and the follower selects the same x", async () => {
    const first = render(ChartSync);
    traffic().focus();
    await user.keyboard("{ArrowRight}{ArrowRight}{Enter}");
    expect(screen.getByTestId("selected-b")).toHaveTextContent("");
    first.unmount();

    const { rerender } = render(ChartSync, {
      share: ["hover", "selection", "brush"],
    });
    traffic().focus();
    await user.keyboard("{ArrowRight}{ArrowRight}{Enter}");
    // One series each, named by its chart's y accessor: the follower selects its own.
    expect(screen.getByTestId("selected-b")).toHaveTextContent(/:1$/);

    // A drag across chart A's plot brushes both.
    const onbrushA = vi.fn();
    await rerender({ share: ["hover", "brush"], onbrushA });
    const hit = screen
      .getByTestId("brush-a")
      .querySelector(".bx--viz-brush__hit") as Element;
    const svg = traffic().parentElement?.querySelector("svg");
    assert(svg);
    svg.getBoundingClientRect = () => rect({ width: 400, height: 288 });
    hit.setPointerCapture = () => {};
    hit.releasePointerCapture = () => {};
    await fireEvent.pointerDown(hit, {
      button: 0,
      pointerId: 1,
      clientX: 100,
      clientY: 100,
    });
    await fireEvent.pointerMove(hit, {
      pointerId: 1,
      buttons: 1,
      clientX: 250,
      clientY: 100,
    });
    await fireEvent.pointerUp(hit, {
      pointerId: 1,
      clientX: 250,
      clientY: 100,
    });
    expect(onbrushA).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("brush-b").textContent).not.toBe("");
    const area = () => document.querySelector(".bx--viz-brush__area");
    const width = area()?.getAttribute("width");
    expect(width).toBeTruthy();

    // A drag that the browser cancels, to scroll, puts the brush back.
    const at = (clientX: number) => ({ pointerId: 2, clientX, clientY: 100 });
    await fireEvent.pointerDown(hit, { ...at(100), button: 0 });
    await fireEvent.pointerMove(hit, { ...at(300), buttons: 1 });
    expect(area()).not.toHaveAttribute("width", width);
    await fireEvent.pointerCancel(hit, at(300));
    expect(area()).toHaveAttribute("width", width);
    await fireEvent.pointerMove(hit, { ...at(200), buttons: 1 });
    expect(area()).toHaveAttribute("width", width);

    // The end of a press may go elsewhere, as when the chart pans.
    await fireEvent.pointerDown(hit, { ...at(100), button: 0 });
    await fireEvent.pointerMove(hit, { ...at(300), buttons: 0 });
    expect(area()).toHaveAttribute("width", width);
  });
});
