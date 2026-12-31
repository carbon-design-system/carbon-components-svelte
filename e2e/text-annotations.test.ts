import { pixels } from "plautus";
import { expect, type Locator, type Page, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const text = (page: Page) => page.getByRole("region", { name: "Contract" });
const list = (page: Page) => page.locator(".bx--text-annotations__list");
const quote = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const active = (page: Page) =>
  page.locator(".bx--text-annotations__entry--active button[aria-current]");

/** The box of words in the text, the first line of them. */
const boxOf = (page: Page, words: string) =>
  text(page).evaluate((root, searched) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      const at = node.data.indexOf(searched);
      if (at === -1) continue;
      const range = document.createRange();
      range.setStart(node, at);
      range.setEnd(node, at + searched.length);
      const { x, y, width, height } = range.getClientRects()[0];
      return { x, y, width, height };
    }
    throw new Error(`no "${searched}"`);
  }, words);

const press = async (page: Page, words: string) => {
  const { x, y, width, height } = await boxOf(page, words);
  await page.mouse.click(x + width / 2, y + height / 2);
};

/** The color beside the first letter of the words, at the top of the line. */
const colorAt = async (page: Page, words: string, dx = 1) => {
  const { x, y } = await boxOf(page, words);
  const image = await pixels(await page.screenshot());
  const { width } = page.viewportSize() ?? { width: Number.NaN };
  const scale = image.width / width;
  return JSON.stringify(
    image.at(Math.round((x + dx) * scale), Math.round((y + 1) * scale)),
  );
};

const scrollTop = (box: Locator) => box.evaluate((node) => node.scrollTop);

const nextFrames = (page: Page) =>
  page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );

const isInside = async (box: Locator, y: number, height: number) => {
  const outer = await box.boundingBox();
  if (!outer) throw new Error("no box");
  return y >= outer.y - 1 && y + height <= outer.y + outer.height + 1;
};

test("pressing words that two comments share goes from one to the next @webkit", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/text-annotations.html");
  await press(page, "€1.2 million");
  await expect(active(page)).toHaveText("€1.2 million");
  await press(page, "€1.2 million");
  await expect(active(page)).toHaveText(
    "€1.2 million a year, in twelve equal parts",
  );
  await press(page, "€1.2 million");
  await expect(active(page)).toHaveText("€1.2 million");

  await press(page, "in twelve equal");
  await expect(active(page)).toHaveText(
    "€1.2 million a year, in twelve equal parts",
  );
  // Words without a mark, and beside a line that ends with one.
  await press(page, "Each invoice");
  await press(page, "three years");
  await expect(active(page)).toHaveText(
    "€1.2 million a year, in twelve equal parts",
  );
});

test("both sides scroll their own box, never the page @webkit", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 420 });
  await page.goto("/text-annotations.html?height=600px");
  await quote(page, "three years").evaluate((element) => element.focus());
  await expect(active(page)).toHaveText("three years");
  const words = await boxOf(page, "three years");
  expect(await isInside(text(page), words.y, words.height)).toBe(true);

  await page.evaluate(() => window.scrollTo(0, 0));
  await press(page, "within thirty days");
  await expect(active(page)).toHaveText("within thirty days");
  const entry = await active(page).boundingBox();
  if (!entry) throw new Error("no entry");
  expect(await isInside(list(page), entry.y, entry.height)).toBe(true);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("an entry stays under the pointer while the one above it folds @webkit", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  await page.goto("/text-annotations.html?active=plants");
  const next = quote(page, "€1.2 million");
  await list(page).evaluate((element) => {
    element.scrollTop = 120;
  });
  await page.evaluate(() => new Promise(requestAnimationFrame));
  const before = await next.boundingBox();
  await next.click();
  await expect(active(page)).toHaveText("€1.2 million");
  await expect(page.getByRole("textbox")).toHaveCount(1);
  const after = await next.boundingBox();
  expect(Math.abs((after?.y ?? 0) - (before?.y ?? 0))).toBeLessThanOrEqual(1);
});

test("a selection and a link in the text keep the active comment", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.goto("/text-annotations.html?active=plants");
  const { x, y, width, height } = await boxOf(page, "within thirty days");
  await page.mouse.move(x + 4, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + width - 4, y + height / 2);
  await page.mouse.up();
  expect(
    await page.evaluate(() => document.getSelection()?.toString()),
  ).toContain("thirty");
  await expect(active(page)).toHaveText("Hamburg, Leipzig and Verona");
});

test("marks the words by how many comments are on them", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/text-annotations.html?active=days");
  const plain = await colorAt(page, "Each invoice");
  const open = await colorAt(page, "in twelve");
  const shared = await colorAt(page, "€1.2");
  const current = await colorAt(page, "within thirty");
  expect(new Set([plain, open, shared, current]).size).toBe(4);
  // The space after the shared words belongs to the longer ones.
  expect(await colorAt(page, " a year")).toBe(open);
  expect(await colorAt(page, "three years")).toBe(plain);

  await quote(page, "three years").click();
  await expect(active(page)).toHaveText("three years");
  expect(await colorAt(page, "three years")).toBe(current);
});

test("marks stay apart in high contrast", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/text-annotations.html?active=days");
  const open = await colorAt(page, "in twelve");
  const current = await colorAt(page, "within thirty");
  expect(open).not.toBe(current);
  expect(open).not.toBe(await colorAt(page, "Each invoice"));
});

test("folds the list to a bar in a narrow container @webkit", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 760 });
  await page.goto("/text-annotations.html");
  const bar = page.getByRole("button", { name: /^Comments/ });
  await expect(bar).toHaveAttribute("aria-expanded", "false");
  await expect(list(page)).toBeHidden();

  await press(page, "within thirty days");
  await expect(bar).toHaveAttribute("aria-expanded", "true");
  const words = await boxOf(page, "within thirty days");
  expect(await isInside(text(page), words.y, words.height)).toBe(true);
  const entry = await active(page).boundingBox();
  if (!entry) throw new Error("no entry");
  expect(await isInside(list(page), entry.y, entry.height)).toBe(true);

  await page.getByRole("textbox").focus();
  await page.keyboard.press("Escape");
  await expect(text(page)).toBeFocused();
  await expect(list(page)).toBeHidden();
});

for (const late of ["threads", "text"])
  test(`goes to the active comment when the ${late} come late @webkit`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 280 });
    await page.goto(`/text-annotations.html?active=years&late=${late}`);
    await expect.poll(() => scrollTop(text(page))).toBeGreaterThan(0);
    const words = await boxOf(page, "three years");
    const entry = await quote(page, "three years").boundingBox();
    if (!entry) throw new Error("no entry");
    expect(await isInside(text(page), words.y, words.height)).toBe(true);
    expect(await isInside(list(page), entry.y, entry.height)).toBe(true);
    await expect(page.getByTestId("reports")).toHaveText("[]");
  });

test("stays where the reader scrolled to before the text came", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 280 });
  await page.goto("/text-annotations.html?active=years&late=manual");
  await list(page).hover();
  await page.mouse.wheel(0, 40);
  await expect.poll(() => scrollTop(list(page))).toBe(40);
  await page.evaluate(() => {
    window.dispatchEvent(new Event("text"));
  });
  await nextFrames(page);
  expect(await scrollTop(text(page))).toBe(0);
  expect(await scrollTop(list(page))).toBe(40);
});

test("keeps the field in view in a comment higher than the list @webkit", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 260 });
  await page.goto("/text-annotations.html");
  await quote(page, "within thirty days").click();
  const field = page.getByRole("textbox");
  await field.click();
  // The field stands at the lower edge, so "Send" opens below it.
  const outer = await list(page).boundingBox();
  const inner = await field.boundingBox();
  if (!outer || !inner) throw new Error("no box");
  await list(page).evaluate(
    (node, by) => {
      node.scrollTop -= by;
    },
    outer.y + outer.height - inner.y - inner.height,
  );
  await field.pressSequentially("I");
  await nextFrames(page);
  const send = await page
    .getByRole("button", { name: "Send", exact: true })
    .boundingBox();
  if (!send) throw new Error("no button");
  expect(await isInside(list(page), send.y, send.height)).toBe(true);
});

test("what opens in the active comment stays in view @webkit", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await page.goto("/text-annotations.html");
  await quote(page, "within thirty days").click();
  const field = page.getByRole("textbox");
  await field.click();
  await field.pressSequentially("I");
  const isVisible = async (name: string) => {
    const box = await page
      .getByRole("button", { name, exact: true })
      .boundingBox();
    return box !== null && (await isInside(list(page), box.y, box.height));
  };
  await expect.poll(() => isVisible("Send")).toBe(true);

  await quote(page, "three years").click();
  await page.getByRole("button", { name: "Show 2" }).click();
  await expect
    .poll(async () => {
      const box = await page
        .getByText("The toll is the only thing that moves.")
        .boundingBox();
      return box !== null && (await isInside(list(page), box.y, box.height));
    })
    .toBe(true);
});

test("follows the text to another version", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/text-annotations.html");
  await page.getByRole("button", { name: "Other version" }).click();
  await expect(quote(page, "within forty-five days")).toBeVisible();
  await expect(
    page.getByText("This text is no longer in the contract"),
  ).toBeVisible();
  expect(await colorAt(page, "within forty-five")).toBe(
    await colorAt(page, "in twelve"),
  );
  await page.getByRole("button", { name: "Other version" }).click();
  await expect(quote(page, "within thirty days")).toBeVisible();
});

for (const query of ["active=days", "second&active=plants", "none"])
  test(`has no accessibility faults with ${query}`, async ({ page }) => {
    await page.goto(`/text-annotations.html?${query}`);
    await parity(page).toHold("axe", { include: "#app" });
  });
