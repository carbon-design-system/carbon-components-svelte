import { render, screen } from "@testing-library/svelte";
import StepLine from "carbon-components-svelte/StepLine/StepLine.svelte";
import StepLineHeader from "carbon-components-svelte/StepLine/StepLineHeader.svelte";

describe("StepLine", () => {
  const steps = [
    { state: "complete", person: { name: "Anna Conti" } },
    { state: "current", text: "15 days" },
  ] as const;

  it("is one picture named by its label", async () => {
    const { rerender } = render(StepLine, {
      labelText: "Waiting for 15 days, step 2 of 2",
      steps,
    });
    const line = screen.getByRole("img");
    expect(line).toHaveAccessibleName("Waiting for 15 days, step 2 of 2");
    expect(line).not.toHaveAttribute("aria-hidden");

    await rerender({ labelText: "" });
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(line).toHaveAttribute("aria-hidden", "true");
  });

  it("draws a line between two steps, solid once the first is over", () => {
    const { container } = render(StepLine, {
      steps: [...steps, { state: "incomplete" }],
    });
    const lines = Array.from(
      container.querySelectorAll(".bx--step-line__line"),
      (line) => line.classList.contains("bx--step-line__line--complete"),
    );

    expect(lines).toEqual([true, false]);
  });
});

describe("StepLineHeader", () => {
  it("takes two steps with the same name", () => {
    render(StepLineHeader, { labels: ["Review", "Legal", "Review"] });
    expect(screen.getAllByText("Review")).toHaveLength(2);
  });
});
