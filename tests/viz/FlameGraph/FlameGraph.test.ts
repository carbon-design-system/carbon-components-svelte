import { render, screen } from "@testing-library/svelte";
import { user } from "../../utils/user";
import FlameGraph from "./FlameGraph.test.svelte";

const levels = () =>
  Array.from(document.querySelectorAll(".bx--viz-block")).map((block) => [
    block.querySelector("tspan")?.textContent,
    Number(block.getAttribute("transform")?.match(/([\d.]+)\)$/)?.[1]),
  ]);

describe("FlameGraph", () => {
  it("starts at the bottom, and keeps the callers there inside a frame", async () => {
    render(FlameGraph);
    expect(levels()).toEqual([
      ["main", 57],
      ["render", 29],
      ["layout", 1],
      ["fetch", 29],
    ]);

    screen.getByRole("slider", { name: "Profile" }).focus();
    await user.keyboard("{ArrowRight}{ArrowRight}{Enter}");
    expect(levels()).toEqual([
      ["main", 57],
      ["render", 29],
      ["layout", 1],
    ]);
  });

  it("grows down with `direction`", () => {
    render(FlameGraph, { direction: "down" });
    expect(levels()).toEqual([
      ["main", 1],
      ["render", 29],
      ["layout", 57],
      ["fetch", 29],
    ]);
  });
});
