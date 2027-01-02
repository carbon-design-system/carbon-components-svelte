// A new page for each test, which can set the clock and the network.
import { expect, type Locator, type Page, test } from "statius/test";
import { parity } from "./helpers/parity";

const ROLE = "Samuel Okafor changed the role Finance editor for 47 people";

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name });
const link = (page: Page, name: string | RegExp) =>
  page.getByRole("link", { name });
const heading = (page: Page, name: string | RegExp) =>
  page.getByRole("heading", { name });
const count = (page: Page) => page.getByRole("status").first();
const search = (page: Page) => page.getByRole("searchbox");
const rows = (page: Page) => page.locator("tbody tr");
const param = (page: Page, name: string) =>
  page.evaluate(
    (key) => new URLSearchParams(window.location.search).get(key),
    name,
  );
const next = (page: Page) =>
  page.getByRole("button", { name: "Next", exact: true });
const back = (page: Page) => page.evaluate(() => history.back());

async function offline(page: Page, value: boolean) {
  await page.evaluate((isOffline) => {
    Object.defineProperty(navigator, "onLine", {
      configurable: true,
      get: () => !isOffline,
    });
  }, value);
}

const delay = (page: Page, ms: number) =>
  page.evaluate((value) => {
    sessionStorage.setItem("delay", String(value));
  }, ms);

async function keepDownload(page: Page) {
  await page.evaluate(() => {
    URL.createObjectURL = (blob) => {
      (blob as Blob).text().then((text) => {
        document.body.dataset.file = text;
      });
      return "#";
    };
  });
}

async function top(row: Locator) {
  const box = await row.boundingBox();
  return box?.y ?? Number.NaN;
}

test.describe("Audit log recipe", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/audit-log.html");
    await expect(count(page)).toHaveText("49 events");
  });

  test("an event opens beside the list, and its row stays where it is", async ({
    page,
  }) => {
    const row = link(page, "Lena Vogt created the key Report 4");
    await row.scrollIntoViewIfNeeded();
    const before = await top(row);
    await row.click();

    await expect(
      heading(page, "Lena Vogt created the key Report 4"),
    ).toBeFocused();
    await expect
      .poll(async () => Math.abs((await top(row)) - before))
      .toBeLessThan(2);
    await parity(page).toHold("axe", { include: "#app" });
  });

  test("one Back closes the details after several events", async ({ page }) => {
    await search(page).fill("Vogt");
    await expect.poll(() => param(page, "q")).toBe("Vogt");
    await expect(link(page, ROLE)).toHaveCount(0);
    await rows(page).first().getByRole("link").click();
    await next(page).click();
    await next(page).click();
    await expect(page.getByText(/^3 of \d+$/)).toBeVisible();

    await back(page);
    await expect(next(page)).toBeHidden();
    await expect(search(page)).toHaveValue("Vogt");
    expect(await param(page, "event")).toBeNull();
  });

  test("the place counts all pages, and Next ends with the page", async ({
    page,
  }) => {
    await button(page, "Next page").click();
    await expect.poll(() => param(page, "page")).toBe("2");
    await expect(rows(page)).toHaveCount(24);
    await rows(page).last().getByRole("link").click();
    await expect(page.getByText("49 of 49", { exact: true })).toBeVisible();
    await expect(next(page)).toBeDisabled();
  });

  test("Copy link follows the open event", async ({ page }) => {
    await page.evaluate(() => {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: {
          writeText: (text: string) => {
            document.body.dataset.copied = text;
            return Promise.resolve();
          },
        },
      });
    });
    await link(page, ROLE).click();
    const first = await param(page, "event");
    await next(page).click();
    await expect.poll(() => param(page, "event")).not.toBe(first);
    await button(page, "Copy link").click();
    await expect(page.locator("body")).toHaveAttribute(
      "data-copied",
      await page.evaluate(() => window.location.href),
    );
  });

  test("everything a person did, and one Back to the event", async ({
    page,
  }) => {
    await link(page, ROLE).click();
    await button(page, "All about Samuel Okafor").click();
    await expect(search(page)).toHaveValue("Samuel Okafor");
    await expect(heading(page, ROLE)).toBeHidden();
    await expect(count(page)).toBeFocused();

    await back(page);
    await expect(heading(page, ROLE)).toBeVisible();
    await expect(search(page)).toHaveValue("");
    await expect(count(page)).toHaveText("49 events");
  });

  test("new events wait for a press, and an open event stays", async ({
    page,
  }) => {
    await link(page, ROLE).click();
    await page.evaluate(() => {
      sessionStorage.removeItem("clock");
    });
    await expect(button(page, "Show 3 new")).toBeVisible({ timeout: 15_000 });
    await expect(count(page)).toHaveText("49 events");
    await button(page, "Show 3 new").click();
    await expect(count(page)).toHaveText("52 events");
    await expect(count(page)).toBeFocused();
    await expect(page.getByText("8 of 52")).toBeVisible();
    await expect(heading(page, ROLE)).toBeVisible();
  });

  test("the rows stay when a request fails, until Try again", async ({
    page,
  }) => {
    await offline(page, true);
    await button(page, "Next page").click();
    await expect(page.getByText("The events weren't loaded")).toBeVisible();
    await expect(link(page, ROLE)).toBeVisible();
    await parity(page).toHold("axe", { include: "#app" });

    await offline(page, false);
    await button(page, "Try again").click();
    await expect(rows(page)).toHaveCount(24);
    await expect(count(page)).toBeFocused();
  });

  test("only the newest answer counts", async ({ page }) => {
    await delay(page, 1500);
    await search(page).fill("Omar");
    await expect.poll(() => param(page, "q")).toBe("Omar");
    await delay(page, 50);
    await search(page).fill("GitHub");
    await expect(link(page, /^GitHub reported/)).toBeVisible();
    await page.waitForTimeout(1800);
    await expect(link(page, /^Omar/)).toHaveCount(0);
  });

  test("no events name the filter that leaves them out", async ({ page }) => {
    await page.goto("/audit-log.html?q=Okonkwo");
    await expect(heading(page, "No events")).toBeVisible();
    await expect(button(page, "Export")).toBeDisabled();
    await parity(page).toHold("axe", { include: "#app" });
    await button(page, /^Without/).click();
    await expect(count(page)).toHaveText("49 events");
    await expect(count(page)).toBeFocused();
  });

  test("when no single filter helps, one press shows the whole log", async ({
    page,
  }) => {
    await page.goto("/audit-log.html?q=Okonkwo&from=now-1m&to=now");
    await expect(button(page, /^In the whole log/)).toBeVisible();
    await expect(button(page, /^Without/)).toHaveCount(0);
    await button(page, /^In the whole log/).click();
    await expect(button(page, /All 180 days/)).toBeVisible();
    await expect(search(page)).toHaveValue("");
    await expect(count(page)).toHaveText(/^1,2\d\d events$/);
  });

  test("an event that is gone, and one that can't be loaded", async ({
    page,
  }) => {
    await page.goto("/audit-log.html?event=e1");
    await expect(page.getByText("This event isn't in the log")).toBeVisible();

    await offline(page, true);
    await page.evaluate(() => {
      history.pushState(null, "", "?event=e900");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    await expect(page.getByText("The event wasn't loaded")).toBeVisible();
    await expect(page.getByText("The events weren't loaded")).toHaveCount(0);
    await offline(page, false);
    await button(page, "Try again").click();
    await expect(heading(page, "Lena Vogt created the key")).toBeVisible();
    await expect(page.getByText("Not in this list")).toBeVisible();
  });

  test("the address gives the same view, and wrong values are left out", async ({
    page,
  }) => {
    await page.goto(
      "/audit-log.html?kind=refused&from=now-30d&to=now&sort=oldest",
    );
    await expect(button(page, /Last 30 days/)).toBeVisible();
    await expect(
      page.getByRole("columnheader", { name: "When" }),
    ).toHaveAttribute("aria-sort", "ascending");
    await expect(rows(page).first()).toContainText("Refused");

    await page.goto(
      "/audit-log.html?kind=x&from=now-400d&to=now&page=-3&size=7",
    );
    await expect(button(page, /Last 7 days/)).toBeVisible();
    await expect(count(page)).toHaveText("49 events");
  });

  test("the export counts all events, in UTC, without formulas", async ({
    page,
  }) => {
    await keepDownload(page);
    await page.goto("/audit-log.html?q=Power+Anlagenbau&from=now-180d&to=now");
    await keepDownload(page);
    await expect(rows(page).first()).toContainText("+Power");
    await button(page, "Export").click();
    await page
      .getByRole("menuitem", { name: /^Export \d+ events as CSV$/ })
      .click();
    const file = page.locator("body");
    await expect(file).toHaveAttribute("data-file", /Time \(UTC\)/);
    const text = (await file.getAttribute("data-file")) ?? "";
    const total = Number.parseInt((await count(page).textContent()) ?? "", 10);
    expect(total).toBeGreaterThan(await rows(page).count());
    expect(text.trim().split("\n")).toHaveLength(total + 1);
    expect(text).toMatch(/\d{4}-\d{2}-\d{2}T[\d:.]+Z/);
    expect(text).toContain("'+Power Anlagenbau GmbH");
  });

  test("an export that fails says that there is no file", async ({ page }) => {
    await offline(page, true);
    await button(page, "Export").click();
    await page
      .getByRole("menuitem", { name: "Export 49 events as JSON" })
      .click();
    await expect(page.getByText("Nothing was exported")).toBeVisible();
  });

  test("on a phone, the details take the place of the list", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await link(page, ROLE).click();
    await expect(rows(page).first()).toBeHidden();
    await button(page, "Back to Audit log").click();
    await expect(link(page, ROLE)).toBeFocused();
    await parity(page).toHold("axe", { include: "#app" });
  });
});
