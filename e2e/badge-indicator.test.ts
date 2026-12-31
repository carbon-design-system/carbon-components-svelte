import { contrastRatio } from "plautus";
import { expect, test } from "./helpers/host";

test("the dot stands out from the page in forced colors", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/badge-indicator.html");
  const dot = page.getByTestId("dot");
  await expect(dot).toBeVisible();
  const colors = await dot.evaluate((el) => {
    const probe = document.createElement("div");
    probe.style.backgroundColor = "CanvasText";
    document.body.append(probe);
    return {
      dot: getComputedStyle(el).backgroundColor,
      text: getComputedStyle(probe).backgroundColor,
    };
  });
  expect(colors.dot).toBe(colors.text);
});

test("a count is readable in every theme", async ({ page }) => {
  await page.goto("/badge-indicator.html");
  const count = page.getByTestId("count");
  await expect(count).toBeVisible();
  for (const theme of ["white", "g10", "g80", "g90", "g100"]) {
    const [text, red] = await count.evaluate((el, theme) => {
      document.documentElement.setAttribute("theme", theme);
      const { color, backgroundColor } = getComputedStyle(el);
      return [color, backgroundColor];
    }, theme);
    expect(contrastRatio(text, red), theme).toBeGreaterThanOrEqual(4.5);
  }
});

test("a count has an edge in forced colors", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "WebKit does not force colors");
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/action-bar-badge.html");
  await expect(page.locator(".bx--badge-indicator--count").first()).toHaveCSS(
    "outline-style",
    "solid",
  );
});

test("the icon of a button with a badge is in the middle", async ({ page }) => {
  await page.goto("/badge-indicator.html");
  const button = page.getByRole("button", { name: "Notifications" });
  const off = await button.evaluate((el) => {
    const middle = (node: Element) => {
      const { top, height } = node.getBoundingClientRect();
      return top + height / 2;
    };
    return middle(el.querySelector("svg") as SVGElement) - middle(el);
  });
  expect(Math.abs(off)).toBeLessThanOrEqual(1);
});
