import { expect, test } from "statius";

test("text in another direction than the page reads its own way @webkit", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/item-label.html");
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  const texts = await page.evaluate(() => {
    const at = (node: Node, index: number) => {
      const range = document.createRange();
      range.setStart(node, index);
      range.setEnd(node, index + 1);
      return range.getBoundingClientRect();
    };
    const textOf = (element: Element) =>
      document.createTreeWalker(element, NodeFilter.SHOW_TEXT).nextNode()!;
    const [wrapped, cut] = [
      ...document.querySelectorAll(".bx--contained-list-item .bx--item-label"),
    ];
    const subtitle = wrapped.querySelector(".bx--item-label__subtitle")!;
    const company = textOf(subtitle);
    const link = cut.querySelector("a")!;
    const title = cut.querySelector(".bx--item-label__title")!;
    return {
      period: at(company, company.textContent!.length - 1).left,
      company: at(company, 0).left,
      companyEnd: at(company, company.textContent!.length - 1).right,
      subtitleEnd: subtitle.getBoundingClientRect().right,
      cutStart: at(textOf(link), 0).left,
      link: link.getBoundingClientRect().toJSON() as DOMRect,
      titleEnd: title.getBoundingClientRect().right,
    };
  });
  expect(texts.period).toBeGreaterThan(texts.company);
  expect(texts.companyEnd).toBeCloseTo(texts.subtitleEnd, 0);
  expect(texts.cutStart).toBeCloseTo(texts.link.left, 0);
  expect(texts.link.right).toBeCloseTo(texts.titleEnd, 0);
});
