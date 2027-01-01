import { render, screen, within } from "@testing-library/svelte";
import { user } from "../utils/user";
import MergeView from "./MergeView.test.svelte";

/** Each letter is a line. */
const text = (lines: string) =>
  Array.from(lines, (line) => `${line}\n`).join("");

const button = (name: string) => screen.getByRole("button", { name });
const conflict = (name: string) =>
  within(screen.getByRole("group", { name: `Conflict ${name}` }));
const output = () => {
  const node = screen.getByTestId("result");
  return [node.textContent?.replaceAll("\n", ""), node.dataset.open];
};
const status = () => screen.getByRole("status").textContent;

// Two conflicts, in the lines "b" and "f".
const two = {
  base: text("abcdefgh"),
  current: text("aBcdeFgh"),
  incoming: text("a2cde6gh"),
};

describe("MergeView", () => {
  it("takes a version, and opens the conflict again", async () => {
    const onChange = vi.fn();
    render(MergeView, { ...two, onChange });
    expect(output()).toEqual(["abcdefgh", "2"]);
    expect(status()).toBe("2 of 2 open");

    await user.click(
      conflict("2 of 2").getByRole("button", { name: "Use Mei" }),
    );
    expect(output()).toEqual(["abcde6gh", "1"]);
    expect(onChange).toHaveBeenLastCalledWith({
      result: text("abcde6gh"),
      openCount: 1,
    });
    expect(button("Undo")).toHaveFocus();

    await user.click(button("Undo"));
    expect(output()).toEqual(["abcdefgh", "2"]);
    expect(onChange).toHaveBeenCalledTimes(2);
    const [use] = conflict("2 of 2").getAllByRole("button", { name: /^Use/ });
    expect(use).toHaveAccessibleName("Use main");
    expect(use).toHaveFocus();
  });

  it("edits both versions, and keeps the text on Cancel", async () => {
    render(MergeView, { ...two });
    const first = conflict("1 of 2");
    await user.click(first.getByRole("button", { name: "Edit" }));
    const field = screen.getByRole("textbox", { name: "Your text" });
    expect(field).toHaveFocus();
    expect(field).toHaveValue("B\n2");

    await user.type(field, "+");
    await user.click(button("Cancel"));
    expect(output()).toEqual(["abcdefgh", "2"]);
    expect(first.getByRole("button", { name: "Edit" })).toHaveFocus();

    await user.click(first.getByRole("button", { name: "Edit" }));
    expect(screen.getByRole("textbox")).toHaveValue("B\n2+");
    await user.click(button("Use Your text"));
    expect(output()).toEqual(["aB2+cdefgh", "1"]);
    expect(button("Undo")).toHaveFocus();
    expect(first.getByText("Your text")).toBeInTheDocument();
  });

  it("is open while the user edits their text again", async () => {
    const onChange = vi.fn();
    render(MergeView, { ...two, onChange });
    await user.click(conflict("2 of 2").getByRole("button", { name: "Edit" }));
    await user.click(button("Use Your text"));
    await user.click(button("Use main"));
    expect(output()).toEqual(["aBcdeF6gh", "0"]);
    onChange.mockClear();

    await user.click(button("Edit"));
    await user.type(screen.getByRole("textbox"), "+");
    expect(output()).toEqual(["aBcdefgh", "1"]);
    expect(onChange).toHaveBeenCalledTimes(1);
    await user.keyboard("{F7}");
    expect(
      screen.getByRole("group", { name: "Conflict 2 of 2" }),
    ).toHaveFocus();

    await user.click(button("Cancel"));
    expect(output()).toEqual(["aBcdeF6gh", "0"]);
    expect(onChange).toHaveBeenLastCalledWith({
      result: text("aBcdeF6gh"),
      openCount: 0,
    });
    expect(button("Edit")).toHaveFocus();

    await user.click(button("Edit"));
    await user.click(button("Use Your text"));
    expect(output()).toEqual(["aBcdeF6+gh", "0"]);
  });

  it("takes an empty text for no lines", async () => {
    render(MergeView, { ...two });
    await user.click(conflict("1 of 2").getByRole("button", { name: "Edit" }));
    await user.clear(screen.getByRole("textbox"));
    await user.click(button("Use Your text"));
    expect(output()).toEqual(["acdefgh", "1"]);
    expect(screen.getByText("1 line removed")).toBeInTheDocument();
  });

  it("goes from one open conflict to the next, and around", async () => {
    render(MergeView, {
      base: text("abcdefghi"),
      current: text("aBcdEfgHi"),
      incoming: text("a2cd5fg8i"),
    });
    const group = (number: number) =>
      screen.getByRole("group", { name: `Conflict ${number} of 3` });
    const next = button("Next conflict");

    await user.click(next);
    expect(group(1)).toHaveFocus();
    await user.click(next);
    expect(group(2)).toHaveFocus();
    await user.click(
      within(group(2)).getByRole("button", { name: "Use main" }),
    );
    await user.keyboard("{F7}");
    expect(group(3)).toHaveFocus();
    await user.keyboard("{F7}");
    expect(group(1)).toHaveFocus();
    await user.keyboard("{Shift>}{F7}{F7}{/Shift}");
    expect(group(1)).toHaveFocus();
  });

  it("has nothing to go to once all are decided", async () => {
    render(MergeView, { ...two });
    await user.click(screen.getAllByRole("button", { name: "Use main" })[0]);
    await user.click(button("Use main"));
    expect(output()).toEqual(["aBcdeFgh", "0"]);
    expect(status()).toBe("All 2 conflicts resolved");
    expect(button("Next conflict")).toBeDisabled();
    expect(button("Previous conflict")).toBeDisabled();
  });

  it("says who made a change, and shows removed lines", async () => {
    render(MergeView, {
      base: text("abcdefghi"),
      current: text("abcDefg9"),
      incoming: text("cDefg9"),
    });
    expect(status()).toBe("No conflicts");
    expect(
      screen.queryByRole("button", { name: "Next conflict" }),
    ).not.toBeInTheDocument();
    expect(screen.getAllByText("Both")).toHaveLength(2);

    const fold = button("2 lines removed Mei");
    expect(fold).toHaveAttribute("aria-expanded", "false");
    await user.click(fold);
    expect(fold).toHaveAttribute("aria-expanded", "true");
    expect(screen.getAllByText("Before")).toHaveLength(2);
  });

  it("folds unchanged lines, and focuses the first it shows", async () => {
    render(MergeView, {
      base: text("abcdefghijk"),
      current: text("Abcdefghijk"),
      incoming: text("abcdefghijk"),
      config: { contextLines: 2 },
    });
    await user.click(button("8 unchanged lines"));
    expect(screen.getByText("d")).toHaveFocus();
  });

  it("shows the start of a long version", async () => {
    const lines = (name: string) =>
      Array.from({ length: 250 }, (_, i) => `${name} ${i}\n`).join("");
    render(MergeView, {
      base: "",
      current: lines("one"),
      incoming: lines("two"),
    });
    expect(screen.queryByText("two 100")).not.toBeInTheDocument();
    await user.click(
      screen.getAllByRole("button", { name: "150 more lines" })[1],
    );
    expect(screen.getByText("two 249")).toBeInTheDocument();
    expect(document.activeElement).toHaveTextContent("two 100");
  });

  describe("when a text changes", () => {
    it("keeps the choices of the same conflicts", async () => {
      const { rerender } = render(MergeView, { ...two });
      await user.click(
        conflict("2 of 2").getByRole("button", { name: "Use Mei" }),
      );
      // A line above, and another version of the first conflict.
      await rerender({ ...two, incoming: text("0a3cde6gh") });
      expect(output()).toEqual(["0abcde6gh", "1"]);
    });

    it("opens a conflict that is another one now", async () => {
      const { rerender } = render(MergeView, { ...two });
      await user.click(
        conflict("2 of 2").getByRole("button", { name: "Use main" }),
      );
      await rerender({ ...two, incoming: text("a2cde7gh") });
      expect(output()).toEqual(["abcdefgh", "2"]);
    });

    it("opens equal conflicts when their number changed", async () => {
      const { rerender } = render(MergeView, {
        base: text("-a-b-c"),
        current: text("1a1b-c"),
        incoming: text("2a2b-c"),
      });
      await user.click(screen.getAllByRole("button", { name: "Use Mei" })[1]);
      expect(output()).toEqual(["-a2b-c", "1"]);
      await rerender({
        base: text("-a-b-c"),
        current: text("1a1b1c"),
        incoming: text("2a2b2c"),
      });
      expect(output()).toEqual(["-a-b-c", "3"]);
    });

    it("keeps an open editor with its text and the focus", async () => {
      const { rerender } = render(MergeView, { ...two });
      await user.click(
        conflict("2 of 2").getByRole("button", { name: "Edit" }),
      );
      const field = screen.getByRole("textbox");
      await user.type(field, "+");
      await rerender({ ...two, incoming: text("0abcde7gh") });
      expect(screen.getByRole("textbox")).toBe(field);
      expect(field).toHaveFocus();
      expect(field).toHaveValue("F\n6+");
      expect(
        conflict("1 of 1").getByText("7", { exact: false }),
      ).toBeInTheDocument();
    });

    it("starts from the typed text when it opens again", async () => {
      const { rerender } = render(MergeView, { ...two });
      await user.click(
        conflict("1 of 2").getByRole("button", { name: "Edit" }),
      );
      await user.type(screen.getByRole("textbox"), "+");
      await user.click(button("Use Your text"));
      expect(output()).toEqual(["aB2+cdefgh", "1"]);

      await rerender({ ...two, incoming: text("a3cde6gh") });
      expect(output()).toEqual(["abcdefgh", "2"]);
      await user.click(
        conflict("1 of 2").getByRole("button", { name: "Edit" }),
      );
      expect(screen.getByRole("textbox")).toHaveValue("B\n2+");
    });
  });
});
