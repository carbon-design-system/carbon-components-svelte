import { expect, test } from "./helpers/host";

test("the summary lines up with its content in both directions", async ({
  page,
}) => {
  await page.goto("/disclosure.html");
  await expect(page.getByTestId("end")).toBeVisible();
  for (const dir of ["ltr", "rtl"]) {
    for (const id of ["end", "start"]) {
      const edges = await page.getByTestId(id).evaluate((el, dir) => {
        document.documentElement.dir = dir;
        const start = (selector: string) => {
          const node = el.querySelector(selector);
          if (!node) throw new Error(`no ${selector}`);
          const range = document.createRange();
          range.selectNodeContents(node);
          const { left, right } = range.getBoundingClientRect();
          return Math.round(dir === "rtl" ? innerWidth - right : left);
        };
        return {
          summary: start(".bx--disclosure__summary"),
          content: start(".bx--disclosure__content span"),
        };
      }, dir);
      expect.soft(edges.summary, `${id} ${dir}`).toBe(edges.content);
    }
  }
});
