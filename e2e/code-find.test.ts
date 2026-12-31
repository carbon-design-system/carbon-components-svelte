import type { Page } from "statius/test";
import { alertRules } from "./fixtures/code-editor-texts";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const code = alertRules.repeat(4);
const value = (page: Page) => page.getByTestId("value");
const count = (page: Page) => page.getByRole("search").getByRole("status");
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const find = (page: Page) => page.getByRole("textbox", { name: "Find" });
const replaceWith = (page: Page) =>
  page.getByRole("textbox", { name: "Replace with" });
const editor = (page: Page) => page.getByRole("textbox", { name: "alerts" });

const open = async (page: Page, search = "") => {
  await page.goto(`/code-find.html?view=live${search}`);
  await button(page, "Find").click();
  await expect(find(page)).toBeFocused();
};

const isMatchInView = (page: Page) =>
  page.locator(".bx--code-editor__match--current").evaluate((match) => {
    const { top, bottom } = match.getBoundingClientRect();
    const view = match
      .closest(".bx--code-editor__scroller")
      ?.getBoundingClientRect();
    return view !== undefined && top >= view.top && bottom <= view.bottom;
  });

test("replaces one after another from the field, and keeps the focus there @webkit", async ({
  page,
}) => {
  await open(page);
  await find(page).fill("payments");
  await expect(count(page)).toHaveText("1 of 16");
  await replaceWith(page).fill("payments-eu");
  await replaceWith(page).press("Enter");
  await expect(count(page)).toHaveText("2 of 16");
  await replaceWith(page).press("Enter");
  await expect(count(page)).toHaveText("3 of 16");
  await expect(replaceWith(page)).toBeFocused();
  await expect(value(page)).toHaveText(
    code
      .replace("Payments", "payments-eu")
      .replace("payments:", "payments-eu:"),
  );
});

test("takes back Replace all in one step, with the focus on the button @webkit", async ({
  page,
}) => {
  await open(page);
  await find(page).fill("payments");
  await replaceWith(page).fill("sepa");
  const all = button(page, "Replace all");
  await all.focus();
  await all.press("Enter");
  await expect(count(page)).toHaveText("16 replaced");
  await expect(value(page)).toHaveText(code.replace(/payments/gi, "sepa"));
  await expect(all).toBeFocused();
  await all.press("ControlOrMeta+z");
  await expect(value(page)).toHaveText(code);
  await expect(all).toBeFocused();
});

// WebKit takes back the text in the bar with it.
test("shows the current match after an undo from the bar", async ({ page }) => {
  await open(page, "&times=40");
  await find(page).fill("payments");
  await replaceWith(page).fill("sepa");
  const all = button(page, "Replace all");
  await all.click();
  await expect(count(page)).toHaveText("160 replaced");
  await all.press("ControlOrMeta+z");
  await expect(count(page)).toHaveText("1 of 160");
  expect(await isMatchInView(page)).toBe(true);
  await expect(all).toBeFocused();
});

test("scrolls to the match, and leaves with it selected @webkit", async ({
  page,
}) => {
  await open(page, "&times=40");
  await find(page).fill("critical");
  await find(page).press("Shift+Enter");
  await expect(count(page)).toHaveText("40 of 40");
  expect(await isMatchInView(page)).toBe(true);
  await find(page).press("Escape");
  await expect(find(page)).toHaveCount(0);
  await expect(editor(page)).toBeFocused();
  const selected = await editor(page).evaluate((el) => {
    if (!(el instanceof HTMLTextAreaElement)) return;
    const { value, selectionStart, selectionEnd } = el;
    return [
      value.slice(selectionStart, selectionEnd),
      value.slice(selectionEnd).includes("critical"),
    ];
  });
  expect(selected).toEqual(["critical", false]);
});

test("leaves the caret in a match visible in high contrast", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  await open(page);
  await find(page).fill("payments");
  const fills = () =>
    page
      .locator(".bx--code-editor__text-match")
      .evaluateAll((matches) => [
        ...new Set(
          matches.map((match) => getComputedStyle(match).backgroundColor),
        ),
      ]);
  expect(await fills()).not.toContain("rgba(0, 0, 0, 0)");
  await editor(page).focus();
  expect(await fills()).toEqual(["rgba(0, 0, 0, 0)"]);
});

test("an editor as high as the rest of its pane scrolls inside it", async ({
  page,
}) => {
  await open(page);
  const box = await page.locator(".live").evaluate((pane) => {
    const root = pane.querySelector(".bx--form-item:has(.bx--code-editor)");
    return {
      past:
        (root?.getBoundingClientRect().bottom ?? 0) -
        pane.getBoundingClientRect().bottom,
      scrolls: [...pane.querySelectorAll(".bx--code-editor__scroller")].some(
        (el) => el.scrollHeight > el.clientHeight,
      ),
    };
  });
  expect(box).toEqual({ past: -1, scrolls: true });
});

test("stands in one row where there is room, and keeps the count on a phone", async ({
  page,
}) => {
  await page.goto("/code-find.html");
  const rows = (id: string) =>
    page
      .getByTestId(id)
      .getByRole("search")
      .evaluate((bar) => bar.getBoundingClientRect().height);
  expect(await rows("matches")).toBe(40);
  expect(await rows("narrow")).toBe(80);
  await expect(page.getByTestId("narrow").getByRole("status")).toBeVisible();
});

test("has no detectable accessibility violations", async ({ page }) => {
  await page.goto("/code-find.html");
  await parity(page).toHold("axe", { include: ["#app"] });
});
