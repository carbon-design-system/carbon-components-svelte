import { render, screen, within } from "@testing-library/svelte";
import { user } from "../../utils/user";
import StageCompare from "./StageCompare.test.svelte";

const rows = () =>
  within(screen.getByRole("table", { name: "Build time" }))
    .getAllByRole("row")
    .map((row) =>
      Array.from(row.children, (cell) => cell.textContent?.trim()).join(" | "),
    );
const strong = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll(".bx--viz-stage-compare__segment--strong b"),
    (name) => name.textContent,
  );

describe("StageCompare", () => {
  it("is a table of both runs and the changes for screen readers", () => {
    render(StageCompare);

    expect(rows()).toEqual([
      "Stage | Run 4 | Run 5 | Change",
      "Install | 47 min | 38 min | −9 min",
      "Lint | 8 min | None | −8 min",
      "Test | 48 min | 24 min | −24 min",
      "Total | 103 min | 62 min | −41 min",
    ]);
  });

  it("colors the stage that changed most, those it is told to, or none", () => {
    const { container, rerender } = render(StageCompare);
    expect(strong(container)).toEqual(["Test", "Test"]);

    rerender({ options: { highlight: ["Install"] } });
    return Promise.resolve()
      .then(() => expect(strong(container)).toEqual(["Install", "Install"]))
      .then(() => rerender({ options: { highlight: [] } }))
      .then(() => expect(strong(container)).toEqual([]));
  });

  it("selects a stage from either run, with one tab stop", async () => {
    const onselect = vi.fn();
    render(StageCompare, { onselect, options: { selectable: true } });
    const buttons = screen.getAllByRole("button");
    expect(buttons.map((button) => button.tabIndex)).toEqual([
      0, -1, -1, -1, -1,
    ]);

    await user.tab();
    await user.keyboard("{ArrowRight}{ArrowRight}{Enter}");
    const pressed = screen.getAllByRole("button", { pressed: true });
    expect(pressed.map((button) => button.getAttribute("aria-label"))).toEqual([
      "Run 4, Test: 48 min, −24 min",
      "Run 5, Test: 24 min, −24 min",
    ]);
    expect(screen.getByTestId("selected")).toHaveTextContent("Test");
    expect(onselect).toHaveBeenCalledTimes(1);
    expect(onselect.mock.calls[0][0]).toMatchObject({
      stage: { id: "Test", label: "Test" },
      values: [48, 24],
      change: -24,
    });

    await user.click(pressed[1]);
    expect(screen.getByTestId("selected")).toHaveTextContent("");
  });

  it("needs two runs", () => {
    render(StageCompare, { data: [] });
    expect(screen.getByRole("group", { name: "Build time" })).toHaveTextContent(
      "No data",
    );
  });
});
