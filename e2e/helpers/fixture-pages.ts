import { readdirSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "statius/test";

const SKIP_PAGES = [
  // The shared host page, with no fixture of its own.
  "host.html",
  // A list of links to the fixtures.
  "index.html",
];

/** Every fixture page a sweep opens, such as `tabs.html`. */
export const FIXTURE_PAGES = readdirSync(
  join(import.meta.dirname, "../fixtures"),
)
  .filter((file) => file.endsWith(".html") && !SKIP_PAGES.includes(file))
  .sort();

/**
 * Opens a fixture page. bivium reads only literal URLs, so each test file
 * that calls this names the pages it opens in `@depends-on-each`.
 */
export function openFixture(page: Page, fixture: string) {
  const navigate = page.goto.bind(page);
  return navigate(`/${fixture}`);
}
