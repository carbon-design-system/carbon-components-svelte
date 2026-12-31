import { render, screen } from "@testing-library/svelte";
import PasswordRequirementsTest from "./PasswordRequirements.test.svelte";

const lines = () =>
  screen.getAllByRole("listitem").map((item) => item.textContent?.trim());
const icons = () =>
  screen
    .getAllByRole("listitem")
    .map((item) => item.querySelector("svg")?.innerHTML);
const said = () => screen.queryByRole("status")?.textContent?.trim() ?? "";

describe("PasswordRequirements", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("says of each requirement whether the password meets it", async () => {
    const { rerender } = render(PasswordRequirementsTest);
    expect(
      screen.getByRole("list", { name: "Password requirements" }),
    ).toBeInTheDocument();
    // Also what an empty password would pass.
    expect(lines()).toEqual([
      "At least 8 characters, not met",
      "A number, not met",
      "No spaces, not met",
    ]);
    expect(screen.getByTestId("unmet")).toHaveTextContent(
      "length number space",
    );

    await rerender({ value: "harbor 7" });
    expect(lines()).toEqual([
      "At least 8 characters, met",
      "A number, met",
      "No spaces, not met",
    ]);
    expect(screen.getByTestId("unmet")).toHaveTextContent("space");
  });

  it("has an icon of its own for met, not met, and an error", async () => {
    const { rerender } = render(PasswordRequirementsTest, { value: "a1" });
    const [open, met] = icons();
    expect(open).not.toBe(met);

    await rerender({ list: { invalid: true } });
    const [error, stillMet] = icons();
    expect(stillMet).toBe(met);
    expect([open, met]).not.toContain(error);
  });

  it("says how many are met once typing pauses, when that has changed", async () => {
    vi.useFakeTimers();
    const { rerender } = render(PasswordRequirementsTest);
    await vi.advanceTimersByTimeAsync(2000);
    expect(said()).toBe("");

    await rerender({ value: "h" });
    await rerender({ value: "h7" });
    await vi.advanceTimersByTimeAsync(500);
    expect(said()).toBe("");
    await vi.advanceTimersByTimeAsync(1000);
    expect(said()).toBe("2 of 3 requirements met");

    await rerender({ value: "harbor-7" });
    await vi.advanceTimersByTimeAsync(1500);
    expect(said()).toBe("All requirements met");
  });
});
