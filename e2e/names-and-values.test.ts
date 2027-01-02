// A new page for each test, which can set the network.
import { expect, type Page, test } from "statius/test";
import { parity } from "./helpers/parity";

const LINES = `# From Jonas
TARIFF_API_TOKEN=demo-tariff-77b0
export TARIFF_TIMEOUT_MS="2500" # 2.5 s
TARIFF_REGION="north "
TARIFF API=1
PDF_WORKERS=6
LOG_LEVEL=info
METER_API_TOKEN=demo-meter-93c4
TARIFF_NOTICE='Two
lines'
SMTP_HOST=
PDF_WORKERS=8
TARIFF_OPEN="no end
demo-alone`;

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" });
const row = (page: Page, name: string) =>
  page.locator("main, form").locator(`tr[data-row="${name}"]`);
const dialog = (page: Page) => page.getByRole("dialog");
const bar = (page: Page) => page.locator(".bx--save-bar");

/** Presses a button of a row, which the save bar can cover. */
async function press(page: Page, name: string) {
  await button(page, name).evaluate((node) =>
    node.scrollIntoView({ block: "center" }),
  );
  await button(page, name).click();
}

async function edit(page: Page, name: string, value: string) {
  await press(page, `Edit ${name}`);
  await page.keyboard.type(value);
  await page.keyboard.press("Enter");
}

async function add(page: Page, lines: string) {
  await button(page, "Add").click();
  await page.getByLabel("Names and values").fill(lines);
}

async function save(page: Page) {
  await button(page, "Check and save").click();
  await button(page, "Save and restart").click();
}

async function offline(page: Page, value: boolean) {
  await page.evaluate((isOffline) => {
    Object.defineProperty(navigator, "onLine", {
      configurable: true,
      get: () => !isOffline,
    });
  }, value);
}

const seen = (page: Page) =>
  page.evaluate(
    () =>
      document.body.outerHTML +
      [...document.querySelectorAll("input")].map(({ value }) => value).join() +
      window.location.href,
  );

test.describe("Names and values recipe", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/names-and-values.html");
    await expect(button(page, "Edit LOG_LEVEL")).toBeVisible();
  });

  test("a secret shows only while somebody asks for it", async ({ page }) => {
    await expect(row(page, "SMTP_PASSWORD")).toContainText("Hidden");
    await press(page, "Show SMTP_PASSWORD");
    await expect(row(page, "SMTP_PASSWORD")).toContainText("demo-mail-5c0d");
    await expect(button(page, "Hide SMTP_PASSWORD")).toBeFocused();

    await press(page, "Show METER_API_TOKEN");
    await expect(row(page, "METER_API_TOKEN")).toContainText("demo-meter-81f2");
    expect(await seen(page)).not.toContain("demo-mail-5c0d");

    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", {
        configurable: true,
        get: () => true,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await expect(row(page, "METER_API_TOKEN")).toContainText("Hidden");
    expect(await seen(page)).not.toContain("demo-meter-81f2");
  });

  test("a secret hides again after 30 seconds", async ({ page }) => {
    await page.clock.install();
    await press(page, "Show SMTP_PASSWORD");
    await page.clock.runFor(1000);
    await expect(row(page, "SMTP_PASSWORD")).toContainText("demo-mail-5c0d");
    await page.clock.runFor(30_000);
    await expect(row(page, "SMTP_PASSWORD")).toContainText("Hidden");
    expect(await seen(page)).not.toContain("demo-mail-5c0d");
  });

  test("the lines say what they do before they do it", async ({ page }) => {
    await add(page, LINES);
    const found = await dialog(page)
      .locator("tbody tr")
      .evaluateAll((rows) =>
        rows.map((row) =>
          [...row.children].map((cell) =>
            cell.querySelector("input")
              ? cell.querySelector("input")?.checked
              : cell.textContent?.replaceAll(/\s+/g, " ").trim(),
          ),
        ),
      );
    expect(found).toEqual([
      [
        "5",
        "Use only A to Z, 0 to 9 and _ in a name Left out",
        "TARIFF API",
        "",
      ],
      ["13", "The quote isn't closed Left out", "TARIFF_OPEN", ""],
      // It can be a secret that was pasted alone.
      ["14", "No = in this line Left out", "", ""],
      ["2", "New", "TARIFF_API_TOKEN", true],
      ["3", "New", "TARIFF_TIMEOUT_MS", false],
      ["4", "New", "TARIFF_REGION Ends with a space", false],
      ["6", "Line 12 counts", "PDF_WORKERS", ""],
      ["7", "Same as now", "LOG_LEVEL", ""],
      ["8", "Replaces the secret", "METER_API_TOKEN", "Yes"],
      ["9", "New", "TARIFF_NOTICE 2 lines", false],
      ["11", "Changes", "SMTP_HOST Empty", ""],
      ["12", "Changes", "PDF_WORKERS", ""],
    ]);
    await parity(page).toHold("axe", { include: "#app" });

    await button(page, "Add 4, change 3").click();
    await expect(bar(page)).toContainText("7 changes not saved");
    await expect(row(page, "TARIFF_TIMEOUT_MS")).toContainText("2500");
    await expect(row(page, "TARIFF_API_TOKEN")).toContainText("Hidden");
    await expect(row(page, "METER_API_TOKEN")).toContainText(
      "Changed, was hidden",
    );
    expect(await seen(page)).not.toMatch(/demo-tariff-77b0|demo-meter-93c4/);

    await button(page, "Check and save").click();
    await expect(dialog(page)).toContainText("Check 7 changes");
    await expect(dialog(page)).toContainText("Empty");
    expect(await seen(page)).not.toMatch(/demo-tariff-77b0|demo-meter-93c4/);
  });

  test("the pasted text is gone after Cancel", async ({ page }) => {
    await add(page, "A_TOKEN=demo-a");
    await dialog(page).getByRole("button", { name: "Cancel" }).click();
    await button(page, "Add").click();
    await expect(page.getByLabel("Names and values")).toHaveValue("");
    await dialog(page).getByRole("button", { name: "Add" }).click();
    await expect(dialog(page)).toContainText("Paste at least one line");
  });

  test("a value and a note in one row are one change", async ({ page }) => {
    await press(page, "Edit PDF_WORKERS");
    await page.keyboard.type("6");
    await page.keyboard.press("Tab");
    await page.keyboard.type("Two for each core");
    await page.keyboard.press("Enter");
    await expect(bar(page)).toContainText("1 change not saved");

    await press(page, "Edit PDF_WORKERS");
    await page.keyboard.type("4");
    await page.keyboard.press("Tab");
    await page.keyboard.type("One for each core");
    await page.keyboard.press("Enter");
    await expect(bar(page)).toHaveAttribute("inert");
  });

  test("a saved variable stays until the save, a new one goes at once", async ({
    page,
  }) => {
    await press(page, "Delete SMTP_HOST");
    await expect(row(page, "SMTP_HOST")).toContainText("Deleted");
    await expect(button(page, "Keep SMTP_HOST")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(button(page, "Delete SMTP_HOST")).toBeFocused();
    await expect(bar(page)).toHaveAttribute("inert");

    await add(page, "AAA=1\nAAB=2");
    await button(page, "Add 2").click();
    await press(page, "Delete AAA");
    await expect(row(page, "AAA")).toHaveCount(0);
    await expect(button(page, "Delete AAB")).toBeFocused();
    await expect(bar(page)).toContainText("1 change not saved");
  });

  test("somebody else's value waits for a choice, and nothing else is lost", async ({
    page,
  }) => {
    await add(page, "TARIFF_API_TOKEN=demo-tariff-77b0");
    await button(page, "Add 1").click();
    await edit(page, "RETRY_LIMIT", "6");
    await save(page);

    await expect(bar(page)).toContainText(
      "Not saved. Somebody else changed 1 variable too.",
    );
    await expect(row(page, "RETRY_LIMIT")).toContainText("Mei Tanaka saved 8.");
    await expect(button(page, "Keep mine")).toBeFocused();
    await parity(page).toHold("axe", { include: "#app" });

    await page.keyboard.press("Enter");
    await expect(button(page, "Check and save")).toBeFocused();
    await expect(bar(page)).toContainText("Not saved yet.");
    await save(page);
    await expect(bar(page)).toContainText("Saved");
    await expect(button(page, "Add")).toBeFocused();
    await expect(row(page, "RETRY_LIMIT")).toContainText("6");
    // It was added as a secret, and stays one.
    await expect(row(page, "TARIFF_API_TOKEN")).toContainText("Hidden");
    await expect(row(page, "TARIFF_API_TOKEN")).not.toContainText("New");
  });

  test("taking their value drops the change", async ({ page }) => {
    await press(page, "Delete RETRY_LIMIT");
    await save(page);
    await button(page, "Take theirs").click();
    await expect(row(page, "RETRY_LIMIT")).not.toContainText("Deleted");
    await expect(row(page, "RETRY_LIMIT")).toContainText("8");
    await expect(button(page, "Add")).toBeFocused();
  });

  test("the draft stays when a save fails", async ({ page }) => {
    await edit(page, "SMTP_PASSWORD", "demo-new");
    await offline(page, true);
    await save(page);
    await expect(bar(page)).toContainText("Your changes are still here.");
    await press(page, "Show SMTP_PASSWORD");
    await expect(row(page, "SMTP_PASSWORD")).toContainText("demo-new");

    await offline(page, false);
    await button(page, "Try again").click();
    await expect(bar(page)).toContainText("Saved");
    await expect(button(page, "Add")).toBeFocused();
    await expect(row(page, "SMTP_PASSWORD")).toContainText("Hidden");
  });

  test("the focus goes to Add after a slow save too", async ({ page }) => {
    await page.evaluate(() => sessionStorage.setItem("delay", "1000"));
    await edit(page, "LOG_LEVEL", "debug");
    await save(page);
    await expect(bar(page)).toContainText("Saved");
    await expect(button(page, "Add")).toBeFocused();
  });

  test("a service without variables starts with Add", async ({ page }) => {
    await page.goto("/names-and-values.html?service=meter-export");
    await button(page, "Add variables").click();
    await page.getByLabel("Names and values").fill("LOG_LEVEL=info");
    await button(page, "Add 1").click();
    await save(page);
    await expect(row(page, "LOG_LEVEL")).toContainText("You");
  });

  test("the search leaves out secret values", async ({ page }) => {
    await page.getByRole("searchbox").fill("demo");
    await expect(page.locator("form")).toContainText("No variable with “demo”");
    await page.getByRole("searchbox").fill("berlin");
    await expect(row(page, "TZ")).toBeVisible();
  });

  test("it fits a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await add(page, LINES);
    const width = () =>
      page.evaluate(() => document.documentElement.scrollWidth);
    expect(await width()).toBe(390);
    await button(page, "Add 4, change 3").click();
    expect(await width()).toBe(390);
  });
});
