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
