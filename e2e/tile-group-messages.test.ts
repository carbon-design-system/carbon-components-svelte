import { expect, test } from "./helpers/host";

for (const query of ["", "rtl"]) {
  test(`the status icon lines up with the tiles and the message (${query || "ltr"})`, async ({
    page,
  }) => {
    await page.goto(`/tile-group-messages.html?${query}`);
    const icons = page.locator(".bx--tile-group__invalid-icon");
    await expect(icons).toHaveCount(4);
    const offsets = await icons.evaluateAll((nodes) =>
      nodes.map((icon) => {
        const group = icon.closest(".bx--tile-group");
        const tiles = group?.querySelector(":scope > div");
        const message = group?.querySelector(".bx--form-requirement");
        if (!tiles || !message) throw new Error("no tiles or message");
        const { top, height } = message.getBoundingClientRect();
        const line = Number.parseFloat(getComputedStyle(message).lineHeight);
        const box = icon.getBoundingClientRect();
        const edge = tiles.getBoundingClientRect();
        return {
          start: Math.round(
            getComputedStyle(icon).direction === "rtl"
              ? edge.right - box.right
              : box.left - edge.left,
          ),
          middle: Math.round(box.top + box.height / 2 - (top + line / 2)),
          wraps: height > line * 1.5,
        };
      }),
    );
    expect(offsets).toEqual(
      [false, true, true, false].map((wraps) => ({
        start: 0,
        middle: 0,
        wraps,
      })),
    );
  });
}
