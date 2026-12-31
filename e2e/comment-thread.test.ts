import { pixels } from "plautus";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test("has no detectable accessibility violations", async ({ page }) => {
  await page.goto("/comment-thread.html");
  await expect(
    page.getByTestId("edit").getByRole("button", { name: "Save" }),
  ).toBeVisible();

  await parity(page).toHold("axe", { include: "#app" });
});

test("never drops the focus while a thread is used with the keyboard @webkit", async ({
  page,
}) => {
  await page.goto("/comment-thread.html");
  const thread = page.getByTestId("open");
  const field = thread.getByRole("textbox", { name: "Reply" });
  const menu = thread.getByRole("button", { name: "Actions" });

  await field.click();
  await page.keyboard.type("@Pa");
  await page.keyboard.press("Enter");
  await page.keyboard.type("two left");
  await expect(thread.getByText("Message to Pavel Novák")).toBeVisible();
  await page.keyboard.press("ControlOrMeta+Enter");
  await expect(thread.getByRole("listitem")).toHaveCount(3);
  await expect(field).toBeFocused();

  await menu.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Edit" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(
    thread.getByRole("textbox", { name: "Edit comment" }),
  ).toBeFocused();
  // The person was told before, so the change sends no message.
  await expect(thread.getByText("Message to")).toHaveCount(0);
  await page.keyboard.type(" in stock");
  await page.keyboard.press("ControlOrMeta+Enter");
  await expect(menu).toBeFocused();
  await expect(thread.getByText("two left in stock")).toBeVisible();

  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /Delete/ })
    .click();
  await expect(thread.getByRole("listitem")).toHaveCount(2);
  await expect(field).toBeFocused();

  await thread.getByRole("button", { name: "Done" }).focus();
  await page.keyboard.press("Enter");
  const toggle = thread.getByRole("button", { name: "Show 2" });
  await expect(toggle).toBeFocused();
  await page.keyboard.press("Enter");
  await thread.getByRole("button", { name: "Reopen" }).focus();
  await page.keyboard.press("Enter");
  await expect(field).toBeFocused();
});

test("keeps a name that wraps beside its face from right to left", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/comment-thread.html?rtl");
  const author = page
    .getByTestId("deleted")
    .getByText("Maximiliane Wolfeschlegelstein-Hausenberger");

  const starts = await author.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return [...range.getClientRects()].map(({ right }) => Math.round(right));
  });

  expect(starts.length).toBeGreaterThan(1);
  expect(new Set(starts).size).toBe(1);
});

test("leaves no edge of a button in a thread without a comment @webkit", async ({
  page,
}) => {
  await page.goto("/comment-thread.html");
  const thread = page.getByTestId("empty");

  await expect(thread.getByRole("textbox", { name: "Reply" })).toBeVisible();
  await expect(thread.getByRole("button")).toHaveCount(0);
  await expect(thread.locator(".bx--comment-field__end")).toBeHidden();
});

test("the field for a reply has no line of its own, and text in it stays in place", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1240, height: 1400 });
  await page.goto("/comment-thread.html");
  const thread = page.getByTestId("shown");
  const field = thread.getByRole("textbox", { name: "Reply" });
  const button = thread.getByRole("button", { name: "Reopen" });
  const before = await field.boundingBox();
  expect(before?.height).toBe(40);

  for (const part of [field, button]) {
    const image = await pixels(part);
    expect(image.at(4, image.height - 1)).toBe(image.at(4, 4));
  }

  await field.fill("Two are left.");
  const send = thread.getByRole("button", { name: "Send and reopen" });
  await expect(send).toBeVisible();
  const after = await field.boundingBox();
  expect([after?.x, after?.y, after?.height]).toEqual([
    before?.x,
    before?.y,
    before?.height,
  ]);
  // A line stands between the two.
  const below = await send.boundingBox();
  expect(below?.y).toBe((after?.y ?? 0) + 41);
});
