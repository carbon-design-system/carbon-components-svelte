import { render, screen } from "@testing-library/svelte";
import { user } from "../utils/user";
import DecisionQueue from "./DecisionQueue.test.svelte";

const question = (id: string, suggestedId?: string) => ({
  id,
  titleText: `Question ${id}`,
  options: [
    { id: "x", text: `${id}, first` },
    { id: "y", text: `${id}, second` },
  ],
  suggestedId,
});
const a = question("a", "y");
const b = question("b");
const c = question("c", "x");

const button = (name: string) => screen.getByRole("button", { name });
const answer = (name: string) => screen.getByRole("radio", { name });
const panel = () => screen.getByRole("region", { name: "Decisions" });
const isOpen = (id: string) =>
  screen.queryByRole("radiogroup", { name: `Question ${id}` }) !== null;

const setup = (props = {}) => {
  const onevent = vi.fn();
  const { component, rerender } = render(DecisionQueue, {
    props: { items: [a, b, c], onevent, ...props },
  });
  return { component, rerender, onevent };
};

describe("DecisionQueue", () => {
  it("starts with the suggested answer, and settles it", async () => {
    const { component, onevent, rerender } = setup();
    expect(component.getState()).toEqual({ openId: "a", selectedIds: {} });
    expect(answer("a, second Suggested")).toBeChecked();
    await user.click(button("Use"));
    expect(onevent.mock.calls).toEqual([
      ["decide", { id: "a", optionId: "y" }],
    ]);
    // The page can refuse it.
    expect(isOpen("a")).toBe(true);
    await rerender({ items: [b, c] });
    expect(isOpen("b")).toBe(true);
    expect(answer("b, first")).toHaveFocus();
    expect(answer("b, first")).not.toBeChecked();
    expect(button("Use")).toBeDisabled();
  });

  it("says each answer that is pressed, and keeps it for an undo", async () => {
    const { component, onevent, rerender } = setup();
    await user.click(answer("a, first"));
    expect(onevent).toHaveBeenLastCalledWith("change", {
      id: "a",
      optionId: "x",
    });
    await user.click(button("Use"));
    expect(onevent).toHaveBeenLastCalledWith("decide", {
      id: "a",
      optionId: "x",
    });
    await rerender({ items: [b, c] });
    await rerender({ items: [a, b, c] });
    expect(isOpen("b")).toBe(true);
    await user.click(button("Question a"));
    expect(answer("a, first")).toBeChecked();
    expect(answer("a, first")).toHaveFocus();
    expect(component.getState()).toEqual({
      openId: "a",
      selectedIds: { a: "x" },
    });
  });

  it.each([
    ["the first item", "a", [b, c, a], "b"],
    ["an item in the middle", "b", [a, c, b], "a"],
    ["the last item, which stays there", "c", [a, b, c], "a"],
  ])(
    "opens the first item after Later on %s",
    async (_, openId, items, next) => {
      const { onevent, rerender } = setup({ startsWith: { openId } });
      await user.click(button("Later"));
      expect(onevent.mock.calls).toEqual([["defer", { id: openId }]]);
      expect(isOpen(openId)).toBe(true);
      await rerender({ items });
      expect(isOpen(next)).toBe(true);
    },
  );

  it("keeps the open item when others come before it", async () => {
    const { rerender } = setup();
    await rerender({ items: [c, b, a] });
    expect(isOpen("a")).toBe(true);
  });

  it("leaves the focus where the user went while the page was busy", async () => {
    const { rerender } = setup();
    await user.click(button("Use"));
    button("Outside").focus();
    await rerender({ items: [b, c] });
    expect(button("Outside")).toHaveFocus();
  });

  it("keeps the focus when somebody else settles the open item", async () => {
    const { rerender } = setup();
    answer("a, second Suggested").focus();
    await rerender({ items: [b, c] });
    expect(answer("b, first")).toHaveFocus();
  });

  it("has nothing to put off with one item, and nothing to decide with none", async () => {
    const { component, rerender } = setup({ items: [a] });
    expect(screen.queryByRole("button", { name: "Later" })).toBeNull();
    await user.click(button("Use"));
    await rerender({ items: [] });
    expect(panel()).toHaveFocus();
    expect(panel()).toHaveTextContent("Decisions 0 Nothing to decide");
    expect(component.getState().openId).toBeUndefined();
  });

  it("shows one more than `max`, and the others behind a button", async () => {
    const items = ["a", "b", "c", "d", "e", "f"].map((id) => question(id));
    const { rerender } = setup({ items: items.slice(0, 5) });
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
    await rerender({ items });
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
    await user.click(button("2 more"));
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
    expect(button("Question e")).toHaveFocus();
  });

  it("selects no answer that is disabled or gone", () => {
    const off = {
      ...a,
      options: [a.options[0], { ...a.options[1], disabled: true }],
    };
    setup({ items: [off], startsWith: { selectedIds: { a: "y" } } });
    expect(button("Use")).toBeDisabled();
  });

  it("passes the item, the option and the size to its slots", () => {
    setup({ drawn: true, items: [a, b], props: { size: "sm" } });
    expect(
      screen.getAllByTestId("picture").map((el) => el.textContent),
    ).toEqual(["a-x", "a-y"]);
    expect(screen.getAllByTestId("avatar").map((el) => el.textContent)).toEqual(
      ["a sm", "a xs", "b xs"],
    );
    expect(answer("a-y a, second Suggested")).toBeChecked();
  });

  it("asks for a reply", async () => {
    const { onevent } = setup();
    await user.click(button("Reply"));
    expect(onevent.mock.calls).toEqual([["reply", { id: "a" }]]);
  });
});
