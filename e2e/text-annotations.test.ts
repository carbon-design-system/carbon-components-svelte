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

const drag = async (page: Page, words: string) => {
  const { x, y, width, height } = await boxOf(page, words);
  await page.mouse.move(x + 1, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + width - 1, y + height / 2, { steps: 4 });
  await page.mouse.up();
};

test("comments on words that were selected @webkit", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/text-annotations.html?active=price");
  await drag(page, "up to €40,000 for each delivery");
  const button = page.getByRole("button", { name: "Comment", exact: true });
  const [box, words] = [
    await button.boundingBox(),
    await boxOf(page, "up to €40,000 for each delivery"),
  ];
  if (!box) throw new Error("no button");
  expect(box.y - words.y - words.height).toBeGreaterThanOrEqual(0);
  expect(box.y - words.y - words.height).toBeLessThan(10);
  expect(Math.abs(box.x + box.width / 2 - words.x - words.width)).toBeLessThan(
    12,
  );

  await button.click();
  const field = page.getByRole("textbox", { name: "Comment" });
  await expect(field).toBeFocused();
  await expect(button).toHaveCount(0);
  await field.fill("Who pays the rest?");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(active(page)).toHaveText("up to €40,000 for each delivery");
  await expect(active(page)).toBeFocused();
  await expect(page.getByText("Who pays the rest?")).toBeVisible();
});

/** Selects the words, their last line `left` pixels above the lower edge. */
const selectNearEnd = (page: Page, words: string, left: number) =>
  text(page).evaluate(
    (root, [searched, space]) => {
      for (const { firstChild: node } of root.querySelectorAll("p")) {
        const at = node?.textContent?.indexOf(searched) ?? -1;
        if (!node || at === -1) continue;
        const range = document.createRange();
        range.setStart(node, at);
        range.setEnd(node, at + searched.length);
        const { bottom } = range.getBoundingClientRect();
        root.scrollTop += bottom + space - root.getBoundingClientRect().bottom;
        document.getSelection()?.removeAllRanges();
        document.getSelection()?.addRange(range);
      }
    },
    [words, left] as const,
  );

/** What of the selected lines the button covers. */
const covered = (page: Page) =>
  page
    .getByRole("button", { name: "Comment", exact: true })
    .evaluate((button) => {
      const box = button.getBoundingClientRect();
      const lines = document.getSelection()?.getRangeAt(0).getClientRects();
      return Array.from(lines ?? []).filter(
        ({ left, right, top, bottom }) =>
          left < box.right &&
          right > box.left &&
          top < box.bottom &&
          bottom > box.top,
      ).length;
    });

for (const [width, left] of [
  [1280, 10],
  [1280, 30],
  [390, 10],
] as const)
  test(`the button keeps clear of words ${left}px above the edge at ${width}px @webkit`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 420 });
    await page.goto("/text-annotations.html");
    await selectNearEnd(page, "up to €40,000 for each delivery", left);
    const button = page.getByRole("button", { name: "Comment", exact: true });
    await expect(button).toBeVisible();
    await nextFrames(page);
    expect(await covered(page)).toBe(0);
    const box = await button.boundingBox();
    if (!box) throw new Error("no button");
    expect(await isInside(text(page), box.y, box.height)).toBe(true);
  });

test("the button follows the words when the text wraps anew @webkit", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/text-annotations.html");
  await drag(page, "within three working days");
  await page.setViewportSize({ width: 900, height: 800 });
  await expect
    .poll(async () => {
      const box = await page
        .getByRole("button", { name: "Comment", exact: true })
        .boundingBox();
      const end = await page.evaluate(() => {
        const rects = document.getSelection()?.getRangeAt(0).getClientRects();
        return Array.from(rects ?? []).at(-1)?.right ?? 0;
      });
      return box && Math.abs(box.x + box.width / 2 - end);
    })
    .toBeLessThan(12);
});

test("leaves room for the handle of a selection made by touch", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto("/text-annotations.html");
  await text(page).evaluate((root) => {
    const title = root.querySelector(".contract > *");
    if (!title) throw new Error("no title");
    title.dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" }),
    );
    document.getSelection()?.selectAllChildren(title);
    // The browser takes the touch over for the selection.
    window.dispatchEvent(new PointerEvent("pointercancel"));
  });
  const button = page.getByRole("button", { name: "Comment", exact: true });
  await expect(button).toBeVisible();
  const [box, words] = [
    await button.boundingBox(),
    await boxOf(page, "What is delivered"),
  ];
  if (!box) throw new Error("no button");
  expect(box.y - words.y - words.height).toBeGreaterThanOrEqual(24);
});

test("a new comment that grows stays in view @webkit", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 420 });
  await page.goto("/text-annotations.html");
  await text(page).evaluate((root) => {
    const last = root.querySelector(".contract > p:last-of-type");
    if (!last) throw new Error("no paragraph");
    root.focus();
    document.getSelection()?.selectAllChildren(last);
  });
  await page.getByRole("button", { name: "Comment", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Comment" })
    .fill("One\nTwo\nThree\nFour\nFive");
  await expect
    .poll(async () => {
      const send = await page
        .getByRole("button", { name: "Send", exact: true })
        .boundingBox();
      return send && isInside(list(page), send.y, send.height);
    })
    .toBe(true);
});

test("reaches the button for selected words with the keyboard @webkit", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/text-annotations.html");
  await drag(page, "within three working days");
  const button = page.getByRole("button", { name: "Comment", exact: true });
  const selection = () =>
    page.evaluate(() => document.getSelection()?.toString());

  await expect(text(page)).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(button).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(text(page)).toBeFocused();
  expect(await selection()).toContain("three working");
  await page.keyboard.press("Escape");
  await expect(button).toHaveCount(0);
  expect(await selection()).toBe("");
  await expect(text(page)).toBeFocused();

  await drag(page, "within three working days");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("textbox", { name: "Comment" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("textbox", { name: "Comment" })).toHaveCount(0);
  await expect(text(page)).toBeFocused();
});

test("the button stays in the box, and goes with the selection @webkit", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 500 });
  await page.goto("/text-annotations.html");
  const button = page.getByRole("button", { name: "Comment", exact: true });
  const isWhole = async () => {
    const box = await button.boundingBox();
    const outer = await text(page).boundingBox();
    if (!box || !outer) throw new Error("no box");
    return (
      box.x >= outer.x &&
      box.x + box.width <= outer.x + outer.width &&
      box.y >= outer.y &&
      box.y + box.height <= outer.y + outer.height
    );
  };
  await text(page).evaluate((root) =>
    document.getSelection()?.selectAllChildren(root.firstElementChild ?? root),
  );
  await expect(button).toBeVisible();
  expect(await isWhole()).toBe(true);
  await press(page, "What is delivered");
  await expect(button).toHaveCount(0);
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
