import { render, screen } from "@testing-library/svelte";
import { user } from "../utils/user";
import StepGrid from "./StepGrid.test.svelte";

const pressed = () =>
  screen
    .getAllByRole("button")
    .filter((button) => button.getAttribute("aria-pressed") === "true")
    .map((button) => button.textContent?.replace(/\s+/g, " ").trim());

describe("StepGrid", () => {
  it("reads each row as one image", () => {
    render(StepGrid);

    expect(
      screen.getAllByRole("img").map((row) => row.getAttribute("aria-label")),
    ).toEqual([
      "Till: 2 done, 1 partly done, 1 not begun",
      "Mail: 1 done, 3 not begun",
    ]);
  });

  it("selects a pressed group, and clears it when pressed again", async () => {
    const onChange = vi.fn();
    render(StepGrid, { onChange });

    await user.click(screen.getByRole("button", { name: "2 Half done" }));
    expect(pressed()).toEqual(["2 Half done"]);
    expect(screen.getByTestId("selected")).toHaveTextContent("half");

    await user.click(screen.getByRole("button", { name: "2 Half done" }));
    expect(pressed()).toEqual([]);
    expect(onChange.mock.calls).toEqual([
      [{ selectedGroupId: "half" }],
      [{ selectedGroupId: undefined }],
    ]);
  });
});
