import { expect, test } from "./helpers/host";

test("an error moves no field in a group, also in an entry of a list", async ({
  page,
}) => {
  await page.goto("/schema-fields-nested.html");
  const steps = () =>
    page.evaluate(() => {
      const groups = document.querySelectorAll(
        ".bx--schema-fields__group-fields",
      );
      return Array.from(groups, (group) => {
        const tops = Array.from(
          group.children,
          (child) => child.getBoundingClientRect().top,
        );
        return tops.slice(1).map((top, i) => Math.round(top - tops[i]));
      });
    });

  const before = await steps();
  // A label, its field and the 2rem to the next one.
  expect(before).toEqual([[96, 96], [96], [96, 96], [96]]);

  const opens = page.getByLabel("Opens (optional)");
  await opens.nth(0).fill("x");
  await opens.nth(1).fill("x");
  await page.evaluate(() => document.querySelector("form")?.requestSubmit());
  await expect(opens.nth(1)).toHaveAttribute("data-invalid", "true");
  expect(await steps()).toEqual(before);
});
