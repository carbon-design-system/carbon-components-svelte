import { render, screen, within } from "@testing-library/svelte";
import FormSection from "./FormSection.test.svelte";

describe("FormSection", () => {
  it("groups its fields under the title and the description", () => {
    render(FormSection);
    const group = screen.getByRole("group", { name: "Schedule" });
    expect(group).toHaveAccessibleDescription("You can change it later.");
    expect(within(group).getByLabelText("Day")).toBeInTheDocument();
  });

  it("is no group without a title", () => {
    render(FormSection);
    expect(screen.getByTestId("plain")).not.toHaveAttribute("role");
    expect(screen.getAllByRole("group")).toHaveLength(2);
  });

  it("fits the heading to the outline", async () => {
    const { rerender } = render(FormSection);
    const level = (name: string, level: number) =>
      screen.getByRole("heading", { name, level });
    expect(level("Schedule", 2)).toBeInTheDocument();
    expect(level("Access", 3)).toBeInTheDocument();
    await rerender({ headingLevel: 4 });
    expect(level("Schedule", 4)).toBeInTheDocument();
  });
});
