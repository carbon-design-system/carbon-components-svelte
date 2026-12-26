import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("ContentSwitcher", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/content-switcher.html");
  });

  test("renders switches", async ({ page }) => {
    await expect(page.getByRole("tab", { name: "First" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Second" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Third" })).toBeVisible();
  });

  test("selects switch on click", async ({ page }) => {
    await page.getByRole("tab", { name: "Second" }).click();
    await expect(page.getByTestId("selected-index")).toContainText("1");
  });

  test("can be located by data-testid", async ({ page }) => {
    const switcher = page.getByTestId("content-switcher");
    await expect(switcher).toBeVisible();
    await switcher.getByRole("tab", { name: "Third" }).click();
    await expect(page.getByTestId("selected-index")).toContainText("2");
  });

  test("first switch is selected by default", async ({ page }) => {
    await expect(page.getByRole("tab", { name: "First" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  test("rounds the selected fill inside a 1px outline, as in v11", async ({
    page,
  }) => {
    const switcher = page.getByTestId("content-switcher");
    const second = page.getByRole("tab", { name: "Second" });
    await second.click();
    await page.mouse.move(0, 0);
    await expect(second).toHaveAttribute("aria-selected", "true");

    const inverse = await page.evaluate(() => {
      const probe = document.createElement("div");
      probe.style.color = "var(--cds-border-inverse)";
      document.body.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    });
    await expect(switcher).toHaveCSS("outline", `${inverse} solid 1px`);
    await expect(switcher).toHaveCSS("outline-offset", "-1px");
    // The middle switch's fill is its rounded ::after, not the button.
    await expect(second).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    expect(
      await second.evaluate(
        (el) => getComputedStyle(el, "::after").borderRadius,
      ),
    ).toBe("4px");
  });

  // Forced colors paint the transparent 2px outline that the focus reset
  // leaves on each resting switch. Every unselected switch drew a box, with
  // a double line between switches, and the 1px focus ring was thinner.
  test("forced colors: one line between switches, and a ring only on focus", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === "webkit", "WebKit does not force colors");
    await page.emulateMedia({ forcedColors: "active" });
    const switcher = page.getByTestId("content-switcher");
    const third = page.getByRole("tab", { name: "Third" });
    await expect(third).toBeVisible();

    await parity(switcher).toHold("borders");
    await parity([switcher]).toHold("ring");
    // The divider between Second and Third reads CanvasText.
    const [divider, text] = await third.evaluate((el) => {
      const probe = document.createElement("div");
      probe.style.color = "CanvasText";
      document.body.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return [getComputedStyle(el, "::before").backgroundColor, color];
    });
    expect(divider).toBe(text);

    await third.focus();
    await parity([switcher]).toHold("ring");
    await expect(third).toHaveCSS("outline-width", "2px");
  });
});

test("right-to-left: the outer edges are drawn and rounded, not the inner ones", async ({
  page,
}) => {
  await page.goto("/content-switcher.html");
  const switches = page.getByTestId("content-switcher").getByRole("tab");
  await expect(switches).toHaveCount(3);
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  const edges = await switches.evaluateAll((nodes) =>
    [nodes[0], nodes[2]].map((node) => {
      const s = getComputedStyle(node);
      return {
        left: [s.borderLeftWidth, s.borderTopLeftRadius],
        right: [s.borderRightWidth, s.borderTopRightRadius],
      };
    }),
  );
  const outer = ["1px", "4px"];
  const inner = ["0px", "0px"];
  expect(edges).toEqual([
    { left: inner, right: outer },
    { left: outer, right: inner },
  ]);
});

test("a bar with a z-index of 1 covers the selected switch", async ({
  page,
}) => {
  await page.goto("/content-switcher.html");
  const selected = page.getByRole("tab", { selected: true });
  const onTop = await selected.evaluate((node) => {
    const box = node.getBoundingClientRect();
    const bar = document.createElement("div");
    bar.style.cssText = "position: fixed; inset: 0; z-index: 1";
    document.body.append(bar);
    return (
      document.elementFromPoint(
        box.left + box.width / 2,
        box.top + box.height / 2,
      ) === bar
    );
  });
  expect(onTop).toBe(true);
});
