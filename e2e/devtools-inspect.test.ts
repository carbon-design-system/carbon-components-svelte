import type {
  inspect,
  InspectedElement,
  InspectedValue,
} from "carbon-components-svelte/devtools";
import { expect, type Page, test } from "./helpers/host";

declare global {
  interface Window {
    inspect: typeof inspect;
  }
}

const inspected = (page: Page, selector: string): Promise<InspectedElement> =>
  page.locator(selector).evaluate((element) => window.inspect(element));

const token = (name: string, value: string) =>
  expect.objectContaining({
    token: name,
    value,
    source: "token",
    nearest: null,
  });
/** The css has the value of a token. */
const written = (value: string, nearest: string) =>
  expect.objectContaining({
    token: null,
    value,
    source: "value",
    nearest: { token: nearest, value },
  });
/** No token has the value. */
const off = (value: string, token: string, nearest: string) =>
  expect.objectContaining({
    token: null,
    value,
    source: "none",
    nearest: { token, value: nearest },
  });

/** A selector without the class that Svelte adds. */
const rule = (value: InspectedValue | null) =>
  value?.rule?.replace(/\.svelte-\w+/g, "");

test.beforeEach(async ({ page }) => {
  await page.goto("/inspect.html");
});

test("tells a token from a color with the same value", async ({ page }) => {
  const colors: [string, unknown, string][] = [
    ["#token", token("text-secondary", "#525252"), ".token"],
    ["#same", written("#161616", "text-primary"), ".same"],
    ["#hex", off("#da1e29", "text-error", "#da1e28"), ".hex"],
    ["#inherited", off("#da1e29", "text-error", "#da1e28"), ".hex"],
    ["#inline", written("#da1e28", "text-error"), "[style]"],
    ["#own-token", token("support-error", "#da1e28"), ".own-token"],
    ["#own-hex", off("#123456", "text-primary", "#161616"), ".own-hex"],
    ["#zone", token("text-secondary", "#c6c6c6"), ".token"],
  ];
  for (const [selector, expected, from] of colors) {
    const { color } = await inspected(page, selector);
    expect(color, selector).toEqual(expected);
    expect(rule(color), selector).toBe(from);
  }
  // No rule sets the color of a plain button.
  const plain = await inspected(page, "#plain");
  expect(plain.color).toMatchObject({ source: "none", rule: null });
  // It follows the theme, but no token has the color.
  const mixed = await inspected(page, "#mix");
  expect(mixed.color).toMatchObject({ source: "none", nearest: null });
});

test("says which element a background comes from", async ({ page }) => {
  const { background } = await inspected(page, "#token");
  expect(background).toMatchObject({ token: "layer-01", from: "#token" });
  const own = await inspected(page, "#own-layer");
  expect(own.background).toEqual(token("layer-01", "#ffffee"));
  const hex = await inspected(page, "#hex");
  expect(hex.background).toMatchObject({ token: "background", from: "body" });
  const button = await inspected(page, "#button");
  expect(button.background).toMatchObject({
    token: "button-primary",
    rule: ".bx--btn--primary",
  });
  // The fill of the selected button is a pseudo-element.
  const selected = await inspected(page, "#switch");
  expect(selected.background?.from).toBe("#switch::after");
  const other = await inspected(page, ".bx--content-switcher-btn >> nth=1");
  expect(other.background?.from).not.toContain("::after");
});

test("names spacing by the css, through shorthands and variables", async ({
  page,
}) => {
  const { padding, margin, gap } = await inspected(page, "#spacing");
  expect(padding).toEqual({
    top: off("13px", "spacing-04", "12px"),
    right: token("spacing-05", "16px"),
    bottom: expect.objectContaining({ value: "0px", source: "none" }),
    left: written("24px", "spacing-06"),
  });
  expect(margin.top).toEqual(written("32px", "spacing-07"));
  expect(gap).toEqual({
    row: token("spacing-03", "8px"),
    column: written("16px", "spacing-05"),
  });
  const rtl = await inspected(page, "#rtl");
  expect(rtl.padding.right).toEqual(token("spacing-07", "32px"));
  expect(rtl.padding.left).toEqual(token("spacing-02", "4px"));
});

test("names a type style when the size and the line height are its own", async ({
  page,
}) => {
  const style = async (selector: string) =>
    (await inspected(page, selector)).type;
  expect(await style("#type-token")).toEqual(
    token("body-compact-02", "16px/22px"),
  );
  expect(await style("#type-class")).toEqual(token("heading-03", "20px/28px"));
  expect(await style("#type-odd")).toEqual(
    off("15px/20px", "code-02", "14px/20px"),
  );
  // A div has the size of the page, and the line height of the reset.
  expect(await style("#lines")).toEqual(
    off("14px/14px", "label-02", "14px/18px"),
  );
  expect(await style("#spacing")).toBeNull();
});

test("gives a line its color on the sides that have one", async ({ page }) => {
  const { border } = await inspected(page, "#lines");
  expect(border).toEqual({
    top: null,
    right: null,
    bottom: token("border-strong", "#8d8d8d"),
    left: written("#0f62fe", "border-interactive"),
  });
});

test("measures contrast only where it knows what is behind the text", async ({
  page,
}) => {
  const contrast = async (selector: string) =>
    (await inspected(page, selector)).contrast;
  expect(await contrast("#faint")).toEqual({
    ratio: 3.03,
    needed: 4.5,
    passes: false,
  });
  expect(await contrast("#type-class")).toMatchObject({ passes: true });
  for (const unknown of ["#on-picture", "#on-faded", "#clear"])
    expect(await contrast(unknown), unknown).toBeNull();
});

test("asks nothing of the contrast of a disabled control", async ({ page }) => {
  for (const selector of ["#disabled", "#disabled-label"])
    expect((await inspected(page, selector)).contrast, selector).toBeNull();
});

test("follows css that changes between two calls", async ({ page }) => {
  const rules = await page.evaluate(() => {
    const element = document.querySelector("#hex") as Element;
    const style = document.createElement("style");
    style.textContent = "#hex { color: #111111 }";
    const rule = () => window.inspect(element).color?.rule;
    const found = [rule()];
    document.head.append(style);
    found.push(rule());
    style.sheet?.insertRule("p#hex { color: #222222 }", 1);
    found.push(rule());
    style.textContent = "html #hex { color: #333333 }";
    found.push(rule());
    style.remove();
    return [...found, rule()];
  });
  expect(rules.slice(1, 4)).toEqual(["#hex", "p#hex", "html #hex"]);
  expect(rules[4]).toBe(rules[0]);
});

test("leaves the page as it was", async ({ page }) => {
  await page.goto("/inspect.html?transition=true");
  const events = await page.evaluate(async () => {
    const element = document.querySelector("#moving") as Element;
    const seen: string[] = [];
    for (const type of ["transitionrun", "transitionend"]) {
      document.addEventListener(type, () => seen.push(type), true);
    }
    const color = () => getComputedStyle(element).color;
    const observer = new MutationObserver(() => {});
    observer.observe(document.documentElement, { attributes: true });
    observer.observe(document.head, { childList: true, subtree: true });
    const before = [color(), document.adoptedStyleSheets.length];
    window.inspect(element);
    const after = [color(), document.adoptedStyleSheets.length];
    const changes = observer.takeRecords().length;
    observer.disconnect();
    await new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
    return { seen, changes, before, after, later: color() };
  });
  expect(events.seen).toEqual([]);
  expect(events.changes).toBe(0);
  expect(events.after).toEqual(events.before);
  expect(events.later).toBe(events.before[0]);
});
