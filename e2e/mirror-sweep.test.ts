// Right-to-left is left-to-right in a mirror: on every fixture page each box
// sits as far from the right edge as it did from the left one. The baseline
// lists, by page, the boxes that keep their side, most of them on purpose: a
// number, a code sample, a popover asked to open to the left. No page may
// report an error either.
// MIRROR_UPDATE=1 rewrites the baseline of the pages that run.
// @depends-on-each e2e/fixtures/*.html
// @reads e2e/mirror-sweep.baseline.json
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { biviumCases } from "./helpers/bivium-cases";
import { FIXTURE_PAGES, openFixture } from "./helpers/fixture-pages";
import { expect, test } from "./helpers/host";
import { unmirrored } from "./helpers/mirror-sweep";

declare global {
  interface Window {
    pageErrors?: string[];
  }
}

const BASELINE = fileURLToPath(
  new URL("mirror-sweep.baseline.json", import.meta.url),
);
const readBaseline = (): Record<string, string[]> =>
  JSON.parse(readFileSync(BASELINE, "utf8"));

/** Pages that draw nothing by themselves: one needs a query, one is a frame. */
const EMPTY = ["date-picker-examples.html", "table-of-contents-framed.html"];

const cases = biviumCases("e2e/mirror-sweep.test.ts");
const pages = FIXTURE_PAGES.filter(
  (page) =>
    !EMPTY.includes(page) && (!cases || cases.has(`e2e/fixtures/${page}`)),
);

/** A ResizeObserver loop reaches the window only, not `pageerror`. */
function collectErrors() {
  const isListening = window.pageErrors !== undefined;
  window.pageErrors = [];
  if (isListening) return;
  for (const type of ["error", "unhandledrejection"])
    addEventListener(type, (event) => {
      const { message, reason } = event as ErrorEvent & PromiseRejectionEvent;
      window.pageErrors?.push(message ?? String(reason));
    });
}

test.describe("mirror sweep", () => {
  test.beforeAll(({ browserName }) => {
    test.skip(browserName !== "chromium", "one engine shows a missed mirror");
  });

  for (const fixture of pages) {
    test(fixture, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      // The host page mounts most fixtures in place, and loads the others.
      await page.evaluate(collectErrors);
      await page.addInitScript(collectErrors);
      const open = () => openFixture(page, fixture);
      const known = readBaseline()[fixture] ?? [];
      let found = await unmirrored(page, open);
      // Most pages settle at once, so only one that differs gets the wait.
      if (found.join() !== known.join())
        found = await unmirrored(page, open, 300);
      expect(await page.evaluate(() => window.pageErrors)).toEqual([]);
      if (process.env.MIRROR_UPDATE) {
        const { [fixture]: _, ...baseline } = readBaseline();
        if (found.length > 0) baseline[fixture] = found;
        const sorted = Object.fromEntries(Object.entries(baseline).sort());
        writeFileSync(BASELINE, `${JSON.stringify(sorted, null, 2)}\n`);
        return;
      }
      expect(found).toEqual(known);
    });
  }
});
