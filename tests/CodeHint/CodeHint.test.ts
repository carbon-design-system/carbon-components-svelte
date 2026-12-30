import { render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { user } from "../utils/user";
import CodeHint from "./CodeHint.test.svelte";

const field = () => screen.getByRole<HTMLTextAreaElement>("textbox");
const names = () =>
  [...document.querySelectorAll("[role=option] .bx--code-hint__name")].map(
    (el) => el.textContent,
  );
const active = () =>
  document.getElementById(field().getAttribute("aria-activedescendant") ?? "");

const items = [
  { text: "query", insertText: "query()", description: "Runs a statement." },
  { text: "connect" },
  { text: "end" },
];

async function type(text: string, props: Record<string, unknown> = {}) {
  render(CodeHint, { props: { items, ...props } });
  await user.click(field());
  await user.keyboard(text);
}

describe("CodeHint", () => {
  it("opens after a dot, and Tab writes the active name", async () => {
    await type("pool");
    expect(names()).toEqual([]);
    await user.keyboard(".");
    expect(names()).toEqual(["query", "connect", "end"]);
    expect(active()).toHaveAccessibleDescription("Runs a statement.");

    await user.keyboard("{Tab}");
    expect(field()).toHaveValue("pool.query()");
    expect(field()).toHaveFocus();
    expect(field().selectionStart).toBe(12);
    expect(names()).toEqual([]);
    expect(field()).not.toHaveAttribute("aria-activedescendant");
  });

  it("narrows while a word is typed, and closes after it", async () => {
    await type("n");
    expect(names()).toEqual(["connect", "end"]);
    await user.keyboard("d");
    expect(names()).toEqual(["end"]);
    await user.keyboard("{Backspace}");
    expect(names()).toEqual(["connect", "end"]);
    await user.keyboard(" ");
    expect(names()).toEqual([]);
  });

  it("has headings only while it shows more than one group", async () => {
    const grouped = [
      { text: "limit", group: { code: "number" } },
      { text: "region", group: "Other types" },
    ];
    await type(".", { items: grouped });
    expect(screen.getAllByRole("group")).toHaveLength(2);
    expect(screen.getByRole("group", { name: "number" })).toBeVisible();
    await user.keyboard("l");
    expect(names()).toEqual(["limit"]);
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
    expect(screen.queryByText("number")).not.toBeInTheDocument();
  });

  it("moves with the arrow and page keys, and writes on Enter", async () => {
    await type(".");
    await user.keyboard("{ArrowDown}");
    expect(active()).toHaveTextContent("connect");
    await user.keyboard("{ArrowUp}{ArrowUp}");
    expect(active()).toHaveTextContent("end");
    await user.keyboard("{PageUp}");
    expect(active()).toHaveTextContent("query");
    await user.keyboard("{PageDown}{Enter}");
    expect(field()).toHaveValue(".end");
  });

  it("leaves Enter and Tab to the field after a name written in full", async () => {
    const props = { items: [{ text: "pool" }, { text: "pools" }] };
    await type("pool", props);
    expect(active()).toHaveTextContent("pool");
    await user.keyboard("{Enter}");
    expect(field()).toHaveValue("pool\n");
    expect(names()).toEqual([]);
    await user.keyboard("pool{Tab}");
    expect(field()).toHaveValue("pool\npool");
    expect(field()).not.toHaveFocus();
  });

  it("stays closed for the word that Escape closed it in", async () => {
    await type("e{Escape}");
    expect(names()).toEqual([]);
    await user.keyboard("n");
    expect(names()).toEqual([]);
    await user.keyboard("{Control>} {/Control}");
    expect(names()).toEqual(["end"]);
    await user.keyboard("{Escape} e");
    expect(names()).not.toEqual([]);
  });

  it("closes when the caret or the focus leaves the word", async () => {
    await type("e{ArrowLeft}");
    expect(names()).toEqual([]);
    await user.keyboard("{Control>} {/Control}");
    expect(names()).not.toEqual([]);
    field().blur();
    await tick();
    expect(names()).toEqual([]);
  });

  it("leaves Tab and Enter to the field while it is closed", async () => {
    await type("zz{Enter}");
    expect(field()).toHaveValue("zz\n");
    await user.keyboard("{Tab}");
    expect(field()).not.toHaveFocus();
  });

  it("leaves the code to a page that cancels the event", async () => {
    const onSelect = vi.fn((event: CustomEvent) => event.preventDefault());
    await type("e", { onSelect });
    await user.click(screen.getByRole("option", { name: "end" }));
    expect(onSelect.mock.calls[0][0].detail).toEqual({ item: items[2] });
    expect(field()).toHaveValue("e");
    expect(field()).toHaveFocus();
  });

  it("asks for the place of the caret, and drops a late answer", async () => {
    const answers: ((items: { text: string }[]) => void)[] = [];
    const suggest = vi.fn(
      (_context: { signal: AbortSignal }) =>
        new Promise<{ text: string }[]>((resolve) => answers.push(resolve)),
    );
    await type("a\n", { items: suggest });
    suggest.mockClear();
    answers.length = 0;
    await user.keyboard("x.e");
    expect(suggest).toHaveBeenLastCalledWith(
      expect.objectContaining({ before: "x.", word: "e", line: 2, column: 3 }),
    );
    const signals = suggest.mock.calls.map(([{ signal }]) => signal.aborted);
    expect(signals).toEqual([true, true, false]);

    answers[2]([{ text: "end" }]);
    answers[1]([{ text: "early" }]);
    expect(await screen.findByRole("option", { name: "end" })).toBeVisible();
    expect(names()).toEqual(["end"]);
  });

  it("stays closed in a read-only field", async () => {
    await type("{Control>} {/Control}", { readonly: true });
    expect(names()).toEqual([]);
  });
});
