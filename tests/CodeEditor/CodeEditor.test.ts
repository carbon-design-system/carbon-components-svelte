import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import CodeEditor from "carbon-components-svelte/CodeEditor/CodeEditor.svelte";
import { user } from "../utils/user";
import CodeEditorTest from "./CodeEditor.test.svelte";

const field = () => screen.getByRole<HTMLTextAreaElement>("textbox");
const place = (offset: number) => {
  field().focus();
  field().setSelectionRange(offset, offset);
  document.dispatchEvent(new Event("selectionchange"));
};

const problem = {
  line: 2,
  column: 5,
  endColumn: 8,
  text: "No such name",
  fix: { text: "Use foo", value: "foo" },
};
const value = "let a;\nlet fou;\n";
const highlight = (code: string) => [
  { type: "keyword", text: code.slice(0, 3) },
  { type: null, text: code.slice(3) },
];

describe("CodeEditor", () => {
  it("is a named field with a number and the colors for each line", () => {
    render(CodeEditor, {
      props: {
        value,
        labelText: "main.ts",
        name: "code",
        highlight,
      },
    });
    expect(field()).toHaveAccessibleName("main.ts");
    expect(field()).toHaveValue(value);
    expect(field()).toHaveAttribute("name", "code");
    expect(screen.getByText("3")).toHaveAttribute("aria-hidden", "true");
    expect(document.querySelector(".tok-keyword")).toHaveTextContent("let");
  });

  it("follows its value and the reader's edits", async () => {
    const { container, rerender } = render(CodeEditor, { props: { value } });
    await rerender({ value: "one" });
    expect(field()).toHaveValue("one");
    await user.type(field(), "x");
    expect(container.querySelector(".bx--code-editor__text")).toHaveTextContent(
      "onex",
    );
  });

  it("keeps the indent on Enter", async () => {
    render(CodeEditor, { props: { value: "  if (a) {" } });
    place(10);
    await user.keyboard("{Enter}b");
    expect(field()).toHaveValue("  if (a) {\n    b");
  });

  it("indents with Tab only when asked to, and says how to leave", async () => {
    const { rerender } = render(CodeEditor, { props: { value: "a" } });
    expect(field()).not.toHaveAccessibleDescription();
    await user.click(field());
    await user.tab();
    expect(field()).not.toHaveFocus();
    expect(field()).toHaveValue("a");

    await rerender({ indentWithTab: true });
    expect(field()).toHaveAccessibleDescription(
      "Press Escape, then Tab, to leave",
    );
    place(0);
    await user.tab();
    expect(field()).toHaveValue("  a");
    await user.keyboard("{Escape}");
    await user.tab();
    expect(field()).not.toHaveFocus();
  });

  it("takes Tab back once the reader goes on typing", async () => {
    render(CodeEditor, { props: { value: "", indentWithTab: true } });
    place(0);
    await user.keyboard("{Escape}a{Tab}");
    expect(field()).toHaveFocus();
    expect(field()).toHaveValue("a ");
  });

  it("puts the fix of a problem in its place", async () => {
    const onFix = vi.fn();
    render(CodeEditorTest, { props: { value, problems: [problem], onFix } });
    expect(field()).toBeInvalid();
    await user.click(screen.getAllByRole("button", { name: "Use foo" })[0]);
    expect(onFix.mock.calls[0][0].detail).toEqual({ problem });
    expect(screen.getByTestId("value").textContent).toBe("let a;\nlet foo;\n");
    expect(field()).toHaveFocus();
    expect(field().selectionStart).toBe(14);
  });

  it("leaves the code to a page that cancels the fix", async () => {
    const onFix = (event: CustomEvent) => event.preventDefault();
    render(CodeEditorTest, { props: { value, problems: [problem], onFix } });
    await user.click(screen.getAllByRole("button", { name: "Use foo" })[0]);
    expect(field()).toHaveValue(value);
  });

  it("has no fix to press when it is read-only, and no line for a problem that is gone", () => {
    render(CodeEditor, {
      props: {
        value,
        readonly: true,
        problems: [problem, { line: 9, text: "Gone" }],
      },
    });
    expect(screen.getAllByText("No such name")).not.toHaveLength(0);
    expect(
      screen.queryByRole("button", { name: "Use foo" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Gone")).not.toBeInTheDocument();
  });

  it("has no colors and no problems in a disabled fieldset", async () => {
    const { rerender } = render(CodeEditorTest, {
      props: { value, highlight, problems: [problem] },
    });
    const colors = () => document.querySelectorAll(".tok-keyword");
    expect(colors()).not.toHaveLength(0);

    await rerender({ closed: true });
    await waitFor(() => expect(field()).toBeValid());
    expect(field()).toBeDisabled();
    expect(colors()).toHaveLength(0);
    expect(screen.queryByText("No such name")).not.toBeInTheDocument();
  });

  it("says what the code is for before how to leave it", async () => {
    const { rerender } = render(CodeEditor, {
      props: { helperText: "Runs once a minute.", indentWithTab: true },
    });
    const leave = "Press Escape, then Tab, to leave";
    expect(field()).toHaveAccessibleDescription(`Runs once a minute. ${leave}`);
    await rerender({ warn: true, warnText: "Fires often." });
    expect(field()).toHaveAccessibleDescription(`Fires often. ${leave}`);
  });

  it("leaves F7 to the browser without a change", async () => {
    const { rerender } = render(CodeEditor, {
      props: { value, savedValue: value },
    });
    const isLeft = () => fireEvent.keyDown(field(), { key: "F7" });
    expect(await isLeft()).toBe(true);
    await rerender({ savedValue: "" });
    expect(await isLeft()).toBe(false);
  });

  it("keeps the changes of a disabled field", () => {
    render(CodeEditorTest, {
      props: { value, savedValue: "let a;\n", closed: true },
    });
    expect(screen.getByTestId("changes")).toHaveTextContent("added 2-2");
  });

  describe("announcements", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    it("says a problem when the caret comes to its line", async () => {
      render(CodeEditor, { props: { value, problems: [problem] } });
      place(0);
      await vi.advanceTimersByTimeAsync(2000);
      expect(screen.queryByRole("status")?.textContent ?? "").toBe("");
      place(9);
      await vi.advanceTimersByTimeAsync(2000);
      expect(screen.getByRole("status")).toHaveTextContent("No such name");
    });

    it("goes through the changes with F7 and says each", async () => {
      render(CodeEditor, {
        props: { value: "  b\nc\nD", savedValue: "a\n  b\nx\nc\nd" },
      });
      place(0);
      const said: Array<[string | null, number]> = [];
      const press = async (shiftKey = false) => {
        await fireEvent.keyDown(field(), { key: "F7", shiftKey });
        await vi.advanceTimersByTimeAsync(2000);
        const { textContent } = screen.getByRole("status");
        said.push([textContent, field().selectionStart]);
      };
      await press();
      await press();
      await press();
      await press();
      await press(true);
      expect(said).toEqual([
        ["Changed line 3", 6],
        ["Lines removed above line 1", 2],
        ["Lines removed below line 1", 2],
        ["Changed line 3", 6],
        ["Lines removed below line 1", 2],
      ]);
    });
  });
});
