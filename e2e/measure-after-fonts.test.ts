import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

// A font that arrives after the text was measured, twice as wide.
const WIDE_FONT = `@font-face {
  font-family: "IBM Plex Sans";
  font-weight: 400;
  src: local("Arial"), local("Liberation Sans"), local("DejaVu Sans");
  size-adjust: 200%;
}`;

// A field that grows with its text is measured again for that alone.
const SAME_ROOM = ".bx--multi-select__names { flex: none; inline-size: 24rem }";

async function loadWideFont(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: WIDE_FONT });
}

test("names of a MultiSelect are counted again after a font loads", async ({
  page,
}) => {
  await page.goto("/multi-select-names.html");
  await page.addStyleTag({ content: SAME_ROOM });
  const names = page.locator(".bx--multi-select__names").nth(1);
  await expect(names).toHaveText("Dallas, Frankfurt, Madrid, Osaka");
  await loadWideFont(page);
  await expect(names).toContainText("+");
});

test("the path of a TreeSelect is cut again after a font loads", async ({
  page,
}) => {
  await page.goto(
    "/tree-select-columns.html?width=448&id=brakes/discs-and-pads/brake-pads/front-axle",
  );
  await page.addStyleTag({ content: SAME_ROOM });
  const path = page.locator(".bx--multi-select__names");
  await expect(path).toHaveText(
    "Brakes / Discs and pads / Brake pads / Front axle",
  );
  await loadWideFont(page);
  await expect(path).toContainText("…");
});
