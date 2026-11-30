import { expect, test } from "./helpers/host";

test("a box portalled into a transformed target sits under its anchor", async ({
  page,
}) => {
  await page.goto("/floating-portal-transformed-target.html");
  const portal = page.locator("[data-floating-portal]");
  await expect(portal).toBeVisible();

  // The box is placed again once it has its size, and again whenever the
  // anchor moves, so poll rather than read once a fixed number of frames
  // later: a read on a loaded CI runner caught it 3 px short.
  await expect(async () => {
    const [anchor, box] = await Promise.all(
      [page.getByTestId("anchor"), portal].map((locator) =>
        locator.evaluate((el) => {
          const { left, top, bottom } = el.getBoundingClientRect();
          return { left, top, bottom };
        }),
      ),
    );
    // Below the anchor and level with its left edge.
    expect(box.top).toBeGreaterThanOrEqual(anchor.bottom);
    expect(box.top - anchor.bottom).toBeLessThan(16);
    expect(Math.abs(box.left - anchor.left)).toBeLessThan(2);
  }).toPass();
});
