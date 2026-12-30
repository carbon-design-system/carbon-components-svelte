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
