import type {
  audit,
  AuditFinding,
  AuditOptions,
} from "carbon-components-svelte/devtools";
import { expect, type Page, test } from "./helpers/host";

declare global {
  interface Window {
    audit: typeof audit;
  }
}

/** As a test gets it: through JSON, without the elements. */
const audited = (
  page: Page,
  options: Omit<AuditOptions, "scope"> = {},
): Promise<ReturnType<typeof audit>> =>
  page.evaluate((options) => window.audit(options), options);

/** A selector without the class that Svelte adds. */
const summary = ({ selector, value, expected, fix }: AuditFinding) => [
  selector.replace(/\.svelte-\w+/g, ""),
  value,
  expected,
  fix,
];

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 900 });
  await page.goto("/audit.html");
});

test("finds each fault once, and the css that mends it", async ({ page }) => {
  const { findings } = await audited(page);
  const found = (check: string) =>
    findings.filter((finding) => finding.check === check).map(summary);

  expect(found("contrast")).toEqual([
    [
      "p.faint:nth-of-type(1)",
      "2.95:1",
      "4.5:1",
      "color: var(--cds-text-helper)",
    ],
    // White is the color of two tokens, so there is no one line to copy.
    ["#on-app", "2.3:1", "4.5:1", null],
  ]);
  expect(found("target")).toEqual([
    ["#crowded", "16px × 16px", "24px × 24px", null],
    ["#beside", "16px × 16px", "24px × 24px", null],
  ]);
  expect(found("overflow")).toEqual([
    ["#cut", expect.stringMatching(/^\d+px hidden$/), "0px", null],
  ]);
  expect(found("spacing")).toEqual([
    ["#odd", "13px", "12px", "padding-block: var(--cds-spacing-04)"],
  ]);
  expect(found("type")).toEqual([
    ["#odd-type", "15px/20px", "14px/20px", null],
  ]);
  expect(found("color")).toEqual([
    ["#hex", "#525252", "#525252", "color: var(--cds-text-secondary)"],
    ["#off", "#8a2b06", "#da1e28", null],
    ["#rival", "#ffffff", "#ffffff", null],
    [
      "#line",
      "#0f62fe",
      "#0f62fe",
      "border-left-color: var(--cds-border-interactive)",
    ],
  ]);
});

test("counts the elements that share a rule, and names the other target", async ({
  page,
}) => {
  const { findings } = await audited(page, { checks: ["spacing", "target"] });
  expect(findings.find(({ check }) => check === "spacing")?.count).toBe(2);
  expect(findings.find(({ check }) => check === "target")?.related).toBe(
    "#beside",
  );
});

test("gives data that JSON keeps, and the element beside it", async ({
  page,
}) => {
  const isSame = await page.evaluate(() => {
    const { findings } = window.audit();
    for (const { element } of findings)
      Object.assign(element, { __svelte_meta: { element } });
    const text = JSON.stringify(findings);
    const parsed: { selector: string }[] = JSON.parse(text);
    return parsed.map(
      ({ selector }, i) =>
        document.querySelector(selector) === findings[i].element,
    );
  });
  expect(isSame.length).toBeGreaterThan(8);
  expect(isSame).not.toContain(false);
});

test("says what it can't check", async ({ page }) => {
  await page.evaluate(() => {
    document.querySelector("#odd")?.attachShadow({ mode: "open" });
  });
  const { notChecked } = await audited(page);
  expect(notChecked).toEqual([
    { checks: ["contrast"], reason: "opacity", count: 1 },
    { checks: ["contrast"], reason: "picture", count: 1 },
    expect.objectContaining({ reason: "shadow", count: 1 }),
  ]);
});

test("leaves the library's own parts out, unless asked", async ({ page }) => {
  expect((await audited(page)).findings).not.toContainEqual(
    expect.objectContaining({ severity: "info" }),
  );
  const { findings } = await audited(page, { carbon: true });
  expect(findings).toContainEqual(
    expect.objectContaining({
      check: "color",
      severity: "info",
      rule: ".bx--user-avatar--gray",
    }),
  );
  // The closed tooltip of the icon button.
  expect(findings.map(({ selector }) => selector).join()).not.toContain(
    "assistive-text",
  );
});

test("looks only where it is asked to", async ({ page }) => {
  const checksOf = (findings: AuditFinding[]) => [
    ...new Set(findings.map(({ check }) => check)),
  ];
  const inside = await page.evaluate(
    () =>
      window.audit({
        scope: document.querySelector("#color") as Element,
        ignore: "#off, #rival, #line",
      }).findings,
  );
  expect(inside.map(({ selector }) => selector)).toEqual(["#hex"]);
  const without = await audited(page, { ignore: "#color, #contrast" });
  expect(checksOf(without.findings)).toEqual([
    "target",
    "overflow",
    "spacing",
    "type",
  ]);
  const large = await audited(page, { checks: ["target"], targetSize: 16 });
  expect(large.findings).toEqual([]);
});

test("names the one element that makes the page scroll", async ({ page }) => {
  await page.goto("/audit.html?wide=true");
  const { findings } = await audited(page, { checks: ["overflow"] });
  const past = findings.filter(({ severity }) => severity === "error");
  // The sections beside it in the grid are as wide.
  expect(past.map(summary)).toEqual([
    ["#wide", "200px past the page", "0px", null],
  ]);
});
