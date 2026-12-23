import { render, screen } from "@testing-library/svelte";
import TargetIndicator from "./TargetIndicator.test.svelte";

const pct = (id: string, part: string) =>
  screen
    .getByTestId(id)
    .querySelector<HTMLElement>(`.bx--viz-target__${part}`)
    ?.style.getPropertyValue("--bx-viz-pct");

describe("TargetIndicator", () => {
  it("names the image with the attainment and the pace, and fills to the value", () => {
    render(TargetIndicator);

    const root = screen.getByRole("img", {
      name: "Quota attainment: 84 of 100, 84%, ahead of pace",
    });
    expect(root).toBe(screen.getByTestId("basic"));
    expect(root).toHaveClass("bx--viz-target--ahead");
    expect(root.querySelector(".bx--viz-target__value")).toHaveTextContent(
      "84 of 100",
    );
    expect(pct("basic", "measure")).toBe("84");
    expect(pct("basic", "expected")).toBe("78");
    expect(pct("basic", "goal")).toBe("100");
  });

  it("is behind pace under the expected tick and on pace at it", async () => {
    const { rerender } = render(TargetIndicator, { value: 60 });
    expect(screen.getByTestId("basic")).toHaveClass("bx--viz-target--behind");
    expect(screen.getByTestId("basic")).toHaveAccessibleName(
      "Quota attainment: 60 of 100, 60%, behind pace",
    );

    await rerender({ value: 78 });
    expect(screen.getByTestId("basic")).toHaveClass("bx--viz-target--on-pace");

    // A prop set to undefined is dropped by rerender on Svelte 5; null clears it.
    await rerender({ value: 78, expected: null });
    expect(screen.getByTestId("basic")).toHaveAttribute(
      "class",
      "bx--viz-target",
    );
    expect(
      screen.getByTestId("basic").querySelector(".bx--viz-target__expected"),
    ).toBeNull();
    expect(screen.getByTestId("basic")).toHaveAccessibleName(
      "Quota attainment: 78 of 100, 78%",
    );
  });

  it("fills up to a shared max and marks the target inside it", () => {
    render(TargetIndicator);

    expect(Number(pct("under-limit", "measure"))).toBeCloseTo(33.33, 1);
    expect(Number(pct("under-limit", "goal"))).toBeCloseTo(66.67, 1);
    expect(pct("over-limit", "measure")).toBe("80");
  });

  it("is over a limit, not past a target, when lower is better", () => {
    render(TargetIndicator);

    const over = screen.getByTestId("over-limit");
    expect(over).toHaveClass("custom", "bx--viz-target--over");
    expect(over).not.toHaveClass("bx--viz-target--met");
    expect(over).toHaveAccessibleName("Budget: 120 of 100, 120%, over budget");

    const under = screen.getByTestId("under-limit");
    expect(under).not.toHaveClass("bx--viz-target--over");
    expect(under).toHaveAccessibleName("Budget: 50 of 100, 50%");
  });

  it("is decorative without a label, unless it shows its text", () => {
    render(TargetIndicator);

    const root = screen.getByTestId("decorative");
    expect(root).toHaveAttribute("aria-hidden", "true");
    expect(root.querySelector(".bx--viz-target__value")).toBeNull();

    const unlabelled = screen.getByTestId("unlabelled");
    expect(unlabelled).not.toHaveAttribute("aria-hidden");
    expect(unlabelled).toHaveTextContent("40 of 100");
  });

  it("extends the track past the target once the value passes it and says the target is met", () => {
    render(TargetIndicator);

    const root = screen.getByTestId("over");
    expect(root).toHaveClass("bx--viz-target--met");
    expect(root).toHaveAccessibleName("Over: 120 von 100, 120%, erreicht");
    expect(pct("over", "measure")).toBe("100");
    expect(Number(pct("over", "goal"))).toBeCloseTo(83.33, 1);
    expect(pct("over", "expected")).toBe("75");
  });

  it("shows nothing for a missing value", () => {
    render(TargetIndicator, { value: null });
    expect(screen.getByTestId("basic")).toHaveAccessibleName(
      "Quota attainment: –",
    );
    expect(pct("basic", "measure")).toBe("0");
  });
});
