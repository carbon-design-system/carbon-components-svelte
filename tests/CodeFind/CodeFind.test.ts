import { fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { user } from "../utils/user";
import CodeFindTest from "./CodeFind.test.svelte";

const value = "let a = 1;\nlet b = a;\nlet c = A;\n";
const code = () =>
  screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Code" });
const find = () =>
  screen.getByRole<HTMLInputElement>("textbox", { name: "Find" });
const replaceWith = () => screen.getByRole("textbox", { name: "Replace with" });
const button = (name: string) => screen.getByRole("button", { name });
const count = () => screen.getByRole("search").querySelector("[role=status]");
const shown = () => screen.getByTestId("value").textContent;
const selectCode = async (start: number, end = start) => {
  code().focus();
  code().setSelectionRange(start, end);
  document.dispatchEvent(new Event("selectionchange"));
  await tick();
};
const selected = () =>
  code().value.slice(code().selectionStart, code().selectionEnd);

describe("CodeFind", () => {
  it("opens from the editor with the selected text, and leaves with the match selected", async () => {
    render(CodeFindTest, { props: { value } });
    expect(screen.queryByRole("search")).not.toBeInTheDocument();
    await selectCode(11, 14);
    await user.keyboard("{Control>}f{/Control}");
    expect(find()).toHaveFocus();
    expect(find()).toHaveValue("let");
    expect(count()).toHaveTextContent("2 of 3");

    await user.keyboard("{Enter}");
    expect(count()).toHaveTextContent("3 of 3");
    expect(find()).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("search")).not.toBeInTheDocument();
    expect(code()).toHaveFocus();
    expect(code().selectionStart).toBe(22);
    expect(selected()).toBe("let");
    expect(document.querySelector(".bx--code-editor__match")).toBeNull();
  });

  it("keeps the caret on Escape without a match", async () => {
    render(CodeFindTest, { props: { value } });
    await selectCode(5);
    await user.keyboard("{Control>}f{/Control}zz{Escape}");
    expect(code()).toHaveFocus();
    expect([code().selectionStart, selected()]).toEqual([5, ""]);
  });

  it("selects its text again with the key, instead of the browser's own search", async () => {
    render(CodeFindTest, { props: { value, open: true, searchText: "let" } });
    find().focus();
    find().setSelectionRange(3, 3);
    const goesOn = await fireEvent.keyDown(find(), { key: "f", ctrlKey: true });
    expect(goesOn).toBe(false);
    expect(find().selectionStart).toBe(0);
  });

  it("replaces the match and goes on behind the new text", async () => {
    render(CodeFindTest, { props: { value, open: true, searchText: "a" } });
    replaceWith().focus();
    await user.keyboard("aa{Enter}");
    expect(shown()).toBe("let aa = 1;\nlet b = a;\nlet c = A;\n");
    expect(count()).toHaveTextContent("3 of 4");
    expect(replaceWith()).toHaveFocus();
    await user.click(button("Replace"));
    expect(shown()).toBe("let aa = 1;\nlet b = aa;\nlet c = A;\n");
    expect(count()).toHaveTextContent("5 of 5");
  });

  it("doesn't replace while the text is composed", async () => {
    render(CodeFindTest, { props: { value, open: true, searchText: "a" } });
    await fireEvent.keyDown(replaceWith(), { key: "Enter", isComposing: true });
    expect(shown()).toBe(value);
  });

  it("says how many it replaced until the code or the search changes", async () => {
    render(CodeFindTest, { props: { value, open: true, searchText: "let " } });
    await user.click(button("Replace all"));
    expect(shown()).toBe("a = 1;\nb = a;\nc = A;\n");
    expect(count()).toHaveTextContent("3 replaced");
    expect(button("Replace all")).toHaveAttribute("aria-disabled", "true");

    await user.type(code(), "x");
    expect(count()).toHaveTextContent("No matches");

    await user.clear(find());
    await user.type(find(), "a");
    await user.click(button("Replace all"));
    expect(count()).toHaveTextContent("3 replaced");
    await user.click(button("Match case"));
    expect(count()).toHaveTextContent("No matches");
  });

  it("only finds in an editor that is read-only", () => {
    const { component } = render(CodeFindTest, {
      props: { value, open: true, searchText: "a", readonly: true },
    });
    expect(count()).toHaveTextContent("1 of 3");
    expect(
      screen.queryByRole("textbox", { name: "Replace with" }),
    ).not.toBeInTheDocument();
    component.getEditor().replaceMatch("b");
    expect(component.getEditor().replaceAllMatches("b")).toBe(0);
    expect(code()).toHaveValue(value);
  });

  it("gives the focus back when the page closes it", async () => {
    render(CodeFindTest, { props: { value, open: true, searchText: "b" } });
    find().focus();
    // Without a click, which would take the focus.
    await fireEvent.click(button("Toggle"));
    expect(code()).toHaveFocus();
    expect(selected()).toBe("b");
  });
});

describe("the search of a CodeEditor", () => {
  it("goes on from the caret, and stays while the focus is elsewhere", async () => {
    const { component } = render(CodeFindTest, {
      props: { value, open: true, searchText: "let" },
    });
    const current = () =>
      JSON.parse(screen.getByTestId("current").textContent ?? "").line;
    expect(current()).toBe(1);
    await selectCode(3);
    expect(current()).toBe(2);
    component.getEditor().nextMatch();
    component.getEditor().nextMatch();
    await tick();
    expect(current()).toBe(1);
    component.getEditor().previousMatch();
    await tick();
    expect(current()).toBe(3);
    find().focus();
    code().focus();
    await tick();
    expect(current()).toBe(3);
  });

  it("replaces one after another at once", () => {
    const { component } = render(CodeFindTest, {
      props: { value, open: true, searchText: "let" },
    });
    component.getEditor().replaceMatch("var");
    component.getEditor().replaceMatch("const");
    expect(code()).toHaveValue("var a = 1;\nconst b = a;\nlet c = A;\n");
    expect(component.getEditor().replaceAllMatches("")).toBe(1);
  });
});
