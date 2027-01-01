import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

/** The distance from the top of each field to the top of the next one. */
const steps = (page: Page) =>
  page.evaluate(() => {
    const fields = document.querySelectorAll(
      "[data-testid=all] .bx--form-section__fields > *, [data-testid=stack] .bx--field-repeater__fields > *",
    );
    // `Search` has a box of its own only with a message.
    const boxes = Array.from(fields, (field) =>
      (field.matches(".bx--search-wrapper")
        ? (field.firstElementChild ?? field)
        : field
      ).getBoundingClientRect(),
    );
    return boxes.slice(1).map((box, index) => {
      const name = fields[index].querySelector("label, legend, .bx--label");
      return [
        name?.textContent?.trim(),
        Math.round(box.top - boxes[index].top),
      ];
    });
  });

async function check(page: Page) {
  await page.getByRole("button", { name: "Check" }).click();
  await expect(page.getByTestId("last")).toHaveAttribute(
    "data-invalid",
    "true",
  );
}

test.describe("FormSection", () => {
  test("an error moves no field", async ({ page }) => {
    await page.goto("/form-section.html");
    const before = await steps(page);
    expect(before.length).toBeGreaterThan(35);
    await check(page);
    expect(await steps(page)).toEqual(before);
  });

  test("an error stands over the tags of its field", async ({ page }) => {
    await page.goto("/form-section.html");
    await check(page);
    const field = page.locator(
      "[data-testid=all] .bx--list-box__wrapper:has(.bx--multi-select__tags)",
    );
    const message = await field.locator(".bx--form-requirement").boundingBox();
    const tags = await field.locator(".bx--multi-select__tags").boundingBox();
    expect((tags?.y ?? 0) - (message?.y ?? 0)).toBeGreaterThanOrEqual(
      message?.height ?? 0,
    );
  });

  test("a removed entry changes nothing for the others", async ({ page }) => {
    await page.goto("/form-section.html");
    await page.getByRole("button", { name: "Remove person 3" }).click();
    const before = await steps(page);
    await check(page);
    expect(await steps(page)).toEqual(before);
  });

  test("an error takes the place of the helper text", async ({ page }) => {
    await page.goto("/form-section.html?helper");
    const before = await steps(page);
    await check(page);
    const after = await steps(page);
    // The lines of a group's two texts differ by up to 4px.
    const moved = after.filter(
      ([, step], index) =>
        Math.abs(Number(step) - Number(before[index][1])) > 4,
    );
    expect(moved).toEqual([]);
  });

  test("a long error keeps clear of the next field", async ({ page }) => {
    await page.goto("/form-section.html?long");
    await check(page);
    const close = await page.evaluate(() => {
      const fields = document.querySelectorAll(
        "[data-testid=all] .bx--form-section__fields > :not(.bx--form-row)",
      );
      return Array.from(fields).flatMap((field) => {
        const message = field.querySelector(".bx--form-requirement");
        const next = field.nextElementSibling;
        if (!message || !next) return [];
        const top = (
          next.matches(".bx--search-wrapper") && next.firstElementChild
            ? next.firstElementChild
            : next
        ).getBoundingClientRect().top;
        const space = Math.round(top - message.getBoundingClientRect().bottom);
        return space < 8 ? [`${field.className}: ${space}`] : [];
      });
    });
    expect(close).toEqual([]);
  });

  test("the last error stays in its section, a fluid one in its field", async ({
    page,
  }) => {
    await page.goto("/form-section.html");
    await check(page);
    const inside = await page.evaluate(() => {
      const bottom = (element: Element | null | undefined) =>
        element?.getBoundingClientRect().bottom ?? 0;
      const messageOf = (id: string) =>
        document
          .querySelector(`[data-testid=${id}]`)
          ?.closest(".bx--form-item")
          ?.querySelector(".bx--form-requirement");
      const fluid = messageOf("fluid");
      return {
        last:
          bottom(messageOf("last")) <= bottom(document.querySelector("form")),
        fluid: bottom(fluid) <= bottom(fluid?.closest(".bx--form-item")),
      };
    });
    expect(inside).toEqual({ last: true, fluid: true });
  });
});
