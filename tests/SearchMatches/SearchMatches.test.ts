import { fireEvent, render, screen } from "@testing-library/svelte";
import { user } from "../utils/user";
import SearchMatches from "./SearchMatches.test.svelte";

const field = () => screen.getByRole("searchbox", { name: "Search" });
const button = (name: string) => screen.getByRole("button", { name });

const setup = (props = {}) => {
  const steps: string[] = [];
  const onsubmit = vi.fn();
  const onstep = (direction: string) => steps.push(direction);
  const { component, rerender } = render(SearchMatches, {
    props: { count: 3, onstep, onsubmit, ...props },
  });
  return { component, rerender, steps, onsubmit };
};

describe("SearchMatches", () => {
  it.each([
    [0, 0, "No matches"],
    [1, 0, "1 match"],
    [17, 0, "17 matches"],
    [17, 3, "3 of 17"],
  ])(
    "with count %s and position %s, says %s in the same status",
    async (count, position, text) => {
      const { rerender } = setup({ count: undefined, position });
      const status = screen.getByRole("status");
      expect(status.textContent?.trim()).toBe("");
      await rerender({ count });
      expect(screen.getByRole("status")).toBe(status);
      expect(status.textContent?.trim()).toBe(text);
    },
  );

  it("goes on with Enter in the field, and doesn't submit its form", async () => {
    const { rerender, steps, onsubmit } = setup();
    await user.type(field(), "{Enter}{Shift>}{Enter}{/Shift}");
    expect(steps).toEqual(["next", "previous"]);
    expect(onsubmit).not.toHaveBeenCalled();

    await fireEvent.keyDown(field(), { key: "Enter", isComposing: true });
    await user.type(field(), "{Meta>}{Enter}{/Meta}");
    await rerender({ count: 0 });
    await user.type(field(), "{Enter}");
    expect(steps).toHaveLength(2);

    await rerender({ count: 3, hasField: false });
    await fireEvent.keyDown(field(), { key: "Enter" });
    expect(steps).toHaveLength(2);
  });

  it("keeps the focus on a button that has nowhere to go", async () => {
    const { rerender, steps } = setup();
    await user.click(button("Previous match"));
    await user.click(button("Next match"));
    expect(steps).toEqual(["previous", "next"]);

    await rerender({ count: 0 });
    expect(button("Next match")).toHaveFocus();
    expect(button("Next match")).toHaveAttribute("aria-disabled", "true");
    await user.keyboard("{Enter}");
    await user.click(button("Previous match"));
    expect(steps).toHaveLength(2);
  });

  it("joins the tab stop of an ActionBar", async () => {
    setup({ bar: true });
    await user.tab();
    expect(field()).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(button("Previous match")).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(button("Next match")).toHaveFocus();
    await user.tab();
    expect(button("Submit")).toHaveFocus();
  });
});
