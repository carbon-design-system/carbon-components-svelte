import { render, screen } from "@testing-library/svelte";
import CodeSnippet from "carbon-components-svelte/CodeSnippet/CodeSnippet.svelte";
import { user } from "../utils/user";
import CodeSnippetFiles from "./CodeSnippetFiles.test.svelte";
import { mockClipboard } from "./helpers";

const files = [
  { title: "App.svelte", code: "<Button>Save</Button>" },
  { title: "main.ts", code: "new App();" },
  { title: "style.css", code: "a { color: red }" },
];

describe("CodeSnippet header", () => {
  it("names the code container by its title", () => {
    const { container } = render(CodeSnippet, {
      props: { type: "multi", code: "x", title: "src/App.svelte" },
    });
    const title = container.querySelector(".bx--snippet__title");
    expect(title).toHaveTextContent("src/App.svelte");
    expect(screen.getByRole("textbox")).toHaveAccessibleName("src/App.svelte");
  });

  it("keeps a consumer's label over the title", () => {
    render(CodeSnippet, {
      props: { type: "multi", code: "x", title: "a.ts", "aria-label": "Mine" },
    });
    expect(screen.getByRole("textbox")).toHaveAccessibleName("Mine");
  });

  it("has no header for a single snippet", () => {
    const { container } = render(CodeSnippet, {
      props: { type: "single", code: "x", title: "a.ts" },
    });
    expect(container.querySelector(".bx--snippet__header")).toBeNull();
  });

  it("shows the selected file in a tab panel named by its tab", () => {
    render(CodeSnippet, {
      props: { type: "multi", files, selectedId: "main.ts" },
    });
    expect(screen.getByRole("tablist")).toHaveAccessibleName("Files");
    expect(screen.getAllByRole("tab").map((tab) => tab.ariaSelected)).toEqual([
      "false",
      "true",
      "false",
    ]);
    const panel = screen.getByRole("tabpanel");
    expect(panel).toHaveAccessibleName("main.ts");
    expect(panel).toHaveTextContent("new App();");
    expect(screen.getByRole("tab", { name: "main.ts" })).toHaveAttribute(
      "aria-controls",
      panel.id,
    );
  });

  it("copies the selected file, and tells which was chosen", async () => {
    const writeText = mockClipboard();
    const onChange = vi.fn();
    render(CodeSnippetFiles, { props: { onChange } });
    await user.click(screen.getByRole("tab", { name: "style.css" }));
    expect(onChange).toHaveBeenCalledWith({
      id: "style.css",
      item: { title: "style.css", code: "a { color: red }" },
    });
    expect(screen.getByTestId("bound")).toHaveTextContent("style.css");
    await user.click(screen.getByRole("button", { name: "Copy to clipboard" }));
    expect(writeText).toHaveBeenCalledWith("a { color: red }");
  });

  it("binds a file's id over its title", async () => {
    render(CodeSnippetFiles, { props: { selectedId: "main.ts" } });
    await user.click(screen.getByRole("tab", { name: "App.svelte" }));
    expect(screen.getByTestId("bound")).toHaveTextContent("app");
    expect(screen.getByRole("tabpanel")).toHaveAccessibleName("App.svelte");
  });

  it("opens a file at its start, and doesn't scroll when the files change", async () => {
    const { rerender } = render(CodeSnippet, {
      props: { type: "multi", files },
    });
    const panel = screen.getByRole("tabpanel");
    panel.scrollTop = 40;
    panel.scrollLeft = 20;
    await rerender({ files: [...files].reverse(), selectedId: "App.svelte" });
    expect([panel.scrollTop, panel.scrollLeft]).toEqual([40, 20]);

    await user.click(screen.getByRole("tab", { name: "main.ts" }));
    expect([panel.scrollTop, panel.scrollLeft]).toEqual([0, 0]);
  });

  it("keeps the selected file when the files reorder", async () => {
    const { rerender } = render(CodeSnippet, {
      props: { type: "multi", files, selectedId: "main.ts" },
    });
    await rerender({ files: [...files].reverse() });
    expect(screen.getByRole("tabpanel")).toHaveTextContent("new App();");
    expect(screen.getByRole("tab", { selected: true })).toHaveTextContent(
      "main.ts",
    );
  });

  it("moves between tabs with the arrow keys, Home and End", async () => {
    render(CodeSnippet, { props: { type: "multi", files } });
    const tabs = screen.getAllByRole("tab");
    tabs[0].focus();
    await user.keyboard("{ArrowRight}");
    expect(tabs[1]).toHaveFocus();
    expect(tabs[1]).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{End}");
    expect(tabs[2]).toHaveFocus();
    await user.keyboard("{Home}");
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
  });

  it("keeps only the selected tab in the tab order", () => {
    render(CodeSnippet, {
      props: { type: "multi", files, selectedId: "style.css" },
    });
    expect(screen.getAllByRole("tab").map((tab) => tab.tabIndex)).toEqual([
      -1, -1, 0,
    ]);
  });

  it("selects the first file when the selected id matches none", () => {
    render(CodeSnippet, {
      props: { type: "multi", files, selectedId: "missing.ts" },
    });
    expect(screen.getByRole("tabpanel")).toHaveTextContent(
      "<Button>Save</Button>",
    );
  });
});
