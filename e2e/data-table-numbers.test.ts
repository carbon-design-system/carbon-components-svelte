import { expect, test } from "./helpers/host";

test("number columns end on the right and read from the left in both directions", async ({
  page,
}) => {
  await page.goto("/data-table-numbers.html");
  await expect(page.getByTestId("ltr-menu")).toBeVisible();

  const tables = await page.evaluate(() => {
    const rect = (
      node: Node,
      start = 0,
      end = node.textContent?.length ?? 0,
    ) => {
      const range = document.createRange();
      range.setStart(node, start);
      range.setEnd(node, end);
      return range.getBoundingClientRect();
    };
    const textNode = (root: Element) => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        if (walker.currentNode.nodeValue?.trim()) return walker.currentNode;
      }
      throw new Error("no text");
    };
    return [...document.querySelectorAll("[data-testid]")].map((root) => {
      const ends = (cells: string) =>
        [...root.querySelectorAll(cells)].map((cell) => {
          const text = textNode(cell);
          const value = text.nodeValue ?? "";
          const from = value.length - value.trimStart().length;
          return Math.round(
            cell.getBoundingClientRect().right -
              rect(text, from, value.trimEnd().length).right,
          );
        });
      const signs = [...root.querySelectorAll("tbody bdi")].flatMap((bdi) => {
        const text = textNode(bdi);
        const sign = text.nodeValue?.search(/[+−]/) ?? -1;
        if (sign < 0) return [];
        return rect(text, sign, sign + 1).left <
          rect(text, sign + 1, sign + 2).left
          ? ["before"]
          : ["after"];
      });
      const button = root.querySelector(
        ".bx--table-column--number .bx--overflow-menu",
      );
      const cell = button?.closest("th");
      return {
        id: (root as HTMLElement).dataset.testid,
        headers: ends("thead .bx--table-column--number"),
        cells: ends("tbody .bx--table-column--number"),
        signs,
        menu:
          button &&
          cell &&
          button.getBoundingClientRect().left -
            cell.getBoundingClientRect().left,
      };
    });
  });

  expect(tables).toHaveLength(8);
  for (const { id, headers, cells, signs, menu } of tables) {
    expect.soft(new Set([...headers, ...cells]), id).toEqual(new Set([16]));
    expect.soft(signs, id).toEqual(["before", "before", "before", "before"]);
    expect.soft(menu, id).toBe(id?.endsWith("menu") ? 0 : null);
  }
});
