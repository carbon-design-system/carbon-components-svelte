import { expect, test } from "./helpers/host";

test.describe("FloatingPortal", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/floating-portal.html");
  });

  test("follows the anchor when content above it moves it", async ({
    page,
  }) => {
    await page.getByTestId("toggle").click();
    const anchor = page.getByTestId("anchor");
    const portal = page.locator("[data-floating-portal]");
    await expect(portal).toBeVisible();

    // The gap between the anchor's bottom and the portal's top.
    const gap = async () => {
      const a = await anchor.boundingBox();
      const p = await portal.boundingBox();
      if (!a || !p) throw new Error("anchor or portal has no box");
      return Math.round(p.y - (a.y + a.height));
    };
    const initial = await gap();
    const top = async () => (await anchor.boundingBox())?.y;
    const before = await top();

    await page.getByTestId("shift").click();
    await expect.poll(top).toBe((before ?? 0) + 80);
    await expect.poll(gap).toBe(initial);

    await page.getByTestId("shift").click();
    await expect.poll(top).toBe(before);
    await expect.poll(gap).toBe(initial);
  });

  test("hides when toggle is clicked again", async ({ page }) => {
    await page.getByTestId("toggle").click();
    await expect(page.getByTestId("floating-inner")).toBeVisible();

    await page.getByTestId("toggle").click();
    await expect(page.getByTestId("floating-inner")).not.toBeVisible();
  });

  test("floating content is visible and within viewport when open", async ({
    page,
  }) => {
    await page.getByTestId("toggle").click();
    const content = page.getByTestId("floating-inner");
    await expect(content).toBeVisible();
    const box = await content.boundingBox();
    expect(box).not.toBeNull();
    const viewport = page.viewportSize();
    if (box && viewport) {
      expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 2);
      expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 2);
    }
  });
});

test.describe("FloatingPortal (intrinsic width)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/floating-portal-intrinsic.html");
  });

  test("exposes intrinsicAlign on portal when intrinsicWidth is true", async ({
    page,
  }) => {
    await page.getByTestId("toggle").click();

    const portal = page.locator("[data-floating-portal]");
    await expect(portal).toBeVisible();
    await expect(portal).toHaveAttribute(
      "data-floating-intrinsic-align",
      "start",
    );
  });

  test("portal content is narrower than a wide anchor when intrinsicWidth is true", async ({
    page,
  }) => {
    await page.getByTestId("toggle").click();

    const anchorBox = await page.getByTestId("anchor").boundingBox();
    const portalBox = await page
      .locator("[data-floating-portal]")
      .boundingBox();
    const innerBox = await page.getByTestId("floating-inner").boundingBox();

    expect(anchorBox).not.toBeNull();
    expect(portalBox).not.toBeNull();
    expect(innerBox).not.toBeNull();
    if (anchorBox && portalBox && innerBox) {
      expect(portalBox.width).toBeLessThan(anchorBox.width - 4);
      expect(innerBox.width).toBeLessThanOrEqual(portalBox.width + 2);
    }
  });
});
