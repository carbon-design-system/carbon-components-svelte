import { expect, test } from "./helpers/host";

const NAMES = [
  "Harbor Freight Inc.",
  "3 Rivers (Ohio)",
  "Kraftverkehr Vogelsbrück GmbH & Co. KG",
  "Trial (2026)",
];

test("a Latin name keeps its order and its start in right-to-left", async ({
  page,
}) => {
  await page.goto("/bidi-names.html");
  const read = await page.evaluate((names) => {
    const wrong: string[] = [];
    let seen = 0;
    const walker = document.createTreeWalker(
      document.querySelector("#app") as Element,
      NodeFilter.SHOW_TEXT,
    );
    const at = (node: Node, start: number) => {
      const range = document.createRange();
      range.setStart(node, start);
      range.setEnd(node, start + 1);
      return range.getBoundingClientRect();
    };
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      const text = node.data.trim();
      const parent = node.parentElement as Element;
      if (!names.includes(text) || !parent.checkVisibility()) continue;
      seen++;
      const first = node.data.indexOf(text);
      const start = at(node, first);
      const end = at(node, first + text.length - 1);
      if (start.top === end.top && start.left >= end.left)
        wrong.push(`${parent.className}: ${text} is out of order`);
      if (start.left < parent.getBoundingClientRect().left - 1)
        wrong.push(`${parent.className}: ${text} is cut at its start`);
    }
    return { seen, wrong };
  }, NAMES);
  expect(read.seen).toBeGreaterThan(20);
  expect(read.wrong).toEqual([]);
});

test("text props keep their order and their alignment in right-to-left", async ({
  page,
}) => {
  await page.goto("/bidi-names.html");
  const read = await page.getByTestId("text-props").evaluate((root) => {
    const wrong: string[] = [];
    let seen = 0;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      const text = node.data.trim();
      const box = node.parentElement as Element;
      if (!/^\d/.test(text) || box.closest(".bx--visually-hidden")) continue;
      seen++;
      const range = document.createRange();
      const start = node.data.indexOf(text);
      const at = (i: number) => {
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        return range.getBoundingClientRect();
      };
      const digit = at(start);
      const next = at(start + 3);
      if (digit.top === next.top && digit.left >= next.left)
        wrong.push(`${text}: out of order`);
      // Each line touches the side the page starts at, or for the detail of
      // a summary, the side it ends at.
      const side = box.matches(".bx--description-list--summary dd")
        ? "left"
        : "right";
      range.selectNodeContents(node);
      const edge = box.getBoundingClientRect()[side];
      for (const line of range.getClientRects())
        if (line.width > 1 && Math.abs(line[side] - edge) > 6)
          wrong.push(`${text}: a line is ${line[side] - edge}px off`);
    }
    return { seen, wrong };
  });
  expect(read).toEqual({ seen: 11, wrong: [] });
});
