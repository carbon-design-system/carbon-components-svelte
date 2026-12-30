import { render, screen } from "@testing-library/svelte";
import type { ComponentProps } from "svelte";
import ChangeCountTest from "./ChangeCount.test.svelte";

/** What is said, and what is drawn. */
function read(count: ComponentProps<ChangeCountTest>["count"]) {
  render(ChangeCountTest, { props: { count } });
  const root = screen.getByTestId("count");
  const drawn = root.querySelector("[aria-hidden]");
  return {
    said: root.querySelector(".bx--visually-hidden")?.textContent,
    drawn: drawn?.textContent?.trim().split(/\s+/),
    all: root.textContent?.trim(),
  };
}

describe("ChangeCount", () => {
  it.each([
    [{ added: 3, removed: 2 }, "3 added, 2 removed", ["+3", "−2"]],
    [{ added: 31 }, "31 added", ["+31"]],
    [{ removed: 18, alignColumns: true }, "18 removed", ["−18"]],
    [
      { added: 1204, removed: 318 },
      "1,204 added, 318 removed",
      ["+1,204", "−318"],
    ],
  ])("says and draws %j", (props, said, drawn) => {
    expect(read(props)).toMatchObject({ said, drawn });
  });

  it("shows the word only when no line changed", () => {
    expect(read({}).all).toBe("Renamed");
  });

  it("doesn't show the word beside a count", () => {
    expect(read({ added: 1 }).all).not.toContain("Renamed");
  });

  it("translates what is said", () => {
    const countText = (added: number, removed: number) =>
      `${added} hinzugefügt, ${removed} entfernt`;
    expect(read({ added: 3, removed: 2, countText }).said).toBe(
      "3 hinzugefügt, 2 entfernt",
    );
  });
});
