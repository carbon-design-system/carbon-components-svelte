import { render, screen, within } from "@testing-library/svelte";
import type { ComponentProps } from "svelte";
import { user } from "../utils/user";
import DiffViewerDetails from "./DiffViewerDetails.test.svelte";

const lines = Array.from({ length: 30 }, (_, i) => `line ${i + 1}`);
const oldText = lines.join("\n");
const newText = lines.toSpliced(19, 1, "changed", "new").join("\n");

const was = { id: "was", side: "old", number: 20 } as const;
const is = { id: "is", side: "new", number: 21 } as const;
const far = { id: "far", side: "new", number: 8 } as const;

const setup = (props: ComponentProps<DiffViewerDetails>) =>
  render(DiffViewerDetails, { props: { oldText, newText, ...props } });

const reply = (id: string) =>
  screen.getByRole<HTMLInputElement>("textbox", { name: `Reply to ${id}` });

/** The text of the line above. */
const above = (id: string) =>
  reply(id)
    .closest(".bx--diff-viewer__details")
    ?.previousElementSibling?.querySelector("[data-line]:last-of-type")
    ?.textContent;

describe("DiffViewer details", () => {
  it.each([false, true])(
    "stands below its line, named after it (side by side: %s)",
    (sideBySide) => {
      const old = { id: "old", side: "old", number: 21 } as const;
      const both = { id: "both", side: "new", number: 22 } as const;
      setup({ sideBySide, details: [is, was, old, both] });
      expect(
        screen
          .getAllByRole("group")
          .map((group) => [
            group.getAttribute("aria-label"),
            within(group).getByRole("textbox").getAttribute("aria-label"),
          ]),
      ).toEqual([
        ["Removed line 20", "Reply to was"],
        ["Added line 21", "Reply to is"],
        ["Old line 21", "Reply to old"],
        ["Line 22", "Reply to both"],
      ]);
      expect(above("was")).toContain("line 20");
      expect(above("is")).toContain("new");
      expect(screen.getByRole("region").querySelector("code input")).toBeNull();
    },
  );

  it("takes its name from the item", () => {
    setup({
      details: [{ ...is, author: "Mei" }],
      detailsLabel: ({ author, number }, change) =>
        `${author} on ${change} line ${number}`,
    });
    expect(
      screen.getByRole("group", { name: "Mei on added line 21" }),
    ).toBeInTheDocument();
  });

  it("keeps what is typed, whatever else changes", async () => {
    const { rerender } = setup({ details: [was, is] });
    const field = reply("is");
    await user.type(field, "Why?");
    field.setSelectionRange(1, 2);

    const other = { id: "other", side: "new", number: 21 } as const;
    const expectKept = async (props: ComponentProps<DiffViewerDetails>) => {
      await rerender(props);
      expect(reply("is")).toBe(field);
      expect(field).toHaveValue("Why?");
      expect(field).toHaveFocus();
    };
    await expectKept({ sideBySide: true });
    await expectKept({ contextLines: 4 });
    await expectKept({
      highlight: (text: string) => [{ type: "string", text }],
    });
    await expectKept({ details: [other, far, was, is] });
    await expectKept({ details: [is] });
    await expectKept({ sideBySide: false });
  });

  it("keeps what is typed when the folds around it open", async () => {
    setup({ details: [far] });
    const field = reply("far");
    await user.type(field, "Why?");
    const [above, below] = screen.getAllByRole("button", { name: /unchanged/ });
    await user.click(above);
    await user.click(below);
    expect(reply("far")).toBe(field);
    expect(field).toHaveValue("Why?");
  });

  it("shows the lines around a folded one, and leaves them open", async () => {
    const { rerender } = setup({ details: [] });
    expect(screen.queryByText("line 8")).not.toBeInTheDocument();
    await rerender({ details: [far] });
    expect(screen.getByText("line 7")).toBeInTheDocument();
    expect(screen.getByText("line 9")).toBeInTheDocument();
    expect(screen.queryByText("line 10")).not.toBeInTheDocument();

    await rerender({ details: [] });
    expect(screen.getByText("line 7")).toBeInTheDocument();
  });

  it("moves the focus to the line above when an item goes with it", async () => {
    setup({ details: [was, is] });
    const [first] = screen.getAllByRole("button", { name: "Resolve" });
    await user.click(first);
    expect(document.activeElement).toHaveTextContent(/^Removed line 20/);
  });

  it("leaves out an item whose line isn't there", () => {
    setup({ details: [{ id: "gone", side: "new", number: 99 }] });
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
  });

  it.each([
    ["new", { oldText: undefined }],
    ["old", { newText: undefined }],
  ] as const)("works in a file that is all %s", (side, props) => {
    setup({ ...props, details: [{ id: "a", side, number: 2 }] });
    expect(above("a")).toBe("line 2");
  });
});
