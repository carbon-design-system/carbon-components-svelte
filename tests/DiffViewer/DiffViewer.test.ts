import { render, screen } from "@testing-library/svelte";
import DiffViewer from "carbon-components-svelte/DiffViewer/DiffViewer.svelte";
import { user } from "../utils/user";

const text = (count: number, changed?: number) =>
  Array.from({ length: count }, (_, i) =>
    i + 1 === changed ? "changed" : `line ${i + 1}`,
  ).join("\n");

const FILE = "pool.ts";

describe("DiffViewer", () => {
  it("names the lines after the file and says what changed", () => {
    render(DiffViewer, {
      props: { fileName: FILE, oldText: text(3), newText: text(3, 2) },
    });
    expect(screen.getByRole("heading", { name: FILE, level: 3 })).toBeVisible();
    const code = screen.getByRole("region", { name: FILE });
    expect(code).toHaveAttribute("tabindex", "0");
    expect(code).toHaveTextContent(
      "line 1 Removed line 2 line 2 Added line 2 changed line 3",
    );
  });

  it("reads the same with both sides beside each other", () => {
    const props = { oldText: text(20), newText: text(21, 19) };
    const read = (sideBySide: boolean) => {
      const { unmount } = render(DiffViewer, {
        props: { ...props, sideBySide },
      });
      const code = screen.getByRole("region");
      for (const el of code.querySelectorAll("[aria-hidden]")) el.remove();
      const { textContent } = code;
      unmount();
      return textContent;
    };
    expect(read(true)).toBe(read(false));
  });

  it("says the counts in words", () => {
    render(DiffViewer, {
      props: {
        oldText: text(3),
        newText: text(4, 2),
        countText: (added: number, removed: number) =>
          `${added} neu, ${removed} entfernt`,
      },
    });
    expect(screen.getByText("2 neu, 1 entfernt")).toBeInTheDocument();
  });

  it("shows folded lines and moves the focus to the first of them", async () => {
    render(DiffViewer, { props: { oldText: text(20), newText: text(20, 20) } });
    expect(screen.queryByText("line 1")).not.toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "16 unchanged lines" }),
    );
    expect(screen.getByText("line 1")).toHaveFocus();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("folds again when the texts change", async () => {
    const { rerender } = render(DiffViewer, {
      props: { oldText: text(20), newText: text(20, 20) },
    });
    await user.click(screen.getByRole("button"));
    await rerender({ oldText: text(20), newText: text(20, 19) });
    expect(
      await screen.findByRole("button", { name: "15 unchanged lines" }),
    ).toBeInTheDocument();
  });

  it.each([
    ["New", { newText: "a\n" }, "a"],
    ["Deleted", { oldText: "a\n" }, "a"],
  ])("says %s once, not on every line", (status, props, code) => {
    render(DiffViewer, { props: { fileName: FILE, ...props } });
    expect(screen.getByText(status)).toBeInTheDocument();
    expect(screen.getByRole("region").textContent?.trim()).toBe(code);
  });

  it.each([
    ["Renamed", { previousFileName: "old.ts", oldText: "a", newText: "a" }],
    ["Binary file", { oldText: "\0", newText: "\0\0" }],
    ["Line endings, CRLF → LF", { oldText: "a\r\n", newText: "a\n" }],
    ["Final newline added", { oldText: "a", newText: "a\n" }],
    ["Executable", { oldText: "a", newText: "a", note: "Executable" }],
    ["No changes", { oldText: "a", newText: "a" }],
  ])("says %s when no line changed", (message, props) => {
    render(DiffViewer, { props: { fileName: FILE, ...props } });
    expect(screen.getByText(message)).toBeInTheDocument();
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
    if (message !== "No changes") {
      expect(screen.queryByText("No changes")).not.toBeInTheDocument();
    }
  });

  it("colors each side from its own text", () => {
    render(DiffViewer, {
      props: {
        oldText: "/* a\nb */",
        newText: "a\nb */",
        highlight: (code: string) => [
          { type: code.startsWith("/*") ? "comment" : null, text: code },
        ],
      },
    });
    const comments = screen
      .getByRole("region")
      .querySelectorAll(".tok-comment");
    expect([...comments].map((el) => el.textContent).join("")).toBe("/* a");
  });
});
