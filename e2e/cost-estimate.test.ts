// A new page for each test, which can set the network.
import { expect, type Page, test } from "statius/test";
import { parity } from "./helpers/parity";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const cost = (page: Page) => page.getByRole("group", { name: "Cost" });
const lines = (page: Page) =>
  cost(page)
    .locator("dl > div")
    .evaluateAll((items) =>
      items.map((item) =>
        [...item.children].map((cell) =>
          cell.textContent?.replaceAll(/\s+/g, " ").trim(),
        ),
      ),
    );
const spoken = (page: Page) =>
  page.locator("body > .bx--visually-hidden [role=status]");

async function offline(page: Page, value: boolean) {
  await page.evaluate((isOffline) => {
    Object.defineProperty(navigator, "onLine", {
      configurable: true,
      get: () => !isOffline,
    });
  }, value);
}

async function choose(page: Page, region: RegExp) {
  await page.getByRole("combobox", { name: "Region" }).click();
  await page.getByRole("option", { name: region }).click();
}

test.describe("Cost beside a form recipe", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/cost-estimate.html");
    await expect(cost(page)).toContainText("Total a month");
  });

  test("each choice says its price, and the lines add up to the total", async ({
    page,
  }) => {
    await expect(
      page.getByRole("radio", { name: "1 copy, +€126.95 a month" }),
    ).toBeVisible();
    await page.getByText("1 copy,").click();
    await page.getByText("30 days,").click();
    expect(await lines(page)).toEqual([
      ["Medium database", "€103.95"],
      ["200 GB storage", "€23.00"],
      ["1 copy", "€126.95"],
      ["Backups for 30 days", "€9.00"],
      ["Total a month", "€262.90"],
      ["Left of the Tariffs budget", "€41.50 over"],
    ]);
    await expect(cost(page)).toContainText("Priya Raman has to approve it");
    await parity(page).toHold("axe", { include: "#app" });

    await page.getByLabel("Name").fill("tariffs-prod");
    await button(page, "Ask for approval").click();
    await expect(
      page.getByText("Priya Raman has to approve tariffs-prod"),
    ).toBeVisible();
  });

  test("the total is announced once, after the last change", async ({
    page,
  }) => {
    // All that is ever said, in order.
    const said = await page.evaluateHandle(() => {
      const texts: string[] = [];
      new MutationObserver((records) => {
        for (const { target, addedNodes } of records) {
          const isStatus = (target as Element).matches("[role=status]");
          for (const node of isStatus ? addedNodes : [])
            texts.push(node.textContent ?? "");
        }
      }).observe(document.body, { childList: true, subtree: true });
      return texts;
    });
    const storage = page.getByLabel("Storage");
    await storage.fill("3");
    await storage.fill("300");
    await expect(spoken(page)).toHaveText("€138.45 a month");
    expect(await said.jsonValue()).toEqual(["€138.45 a month"]);
  });

  test("a field that can't be read leaves the total without its lines", async ({
    page,
  }) => {
    await page.getByText("1 copy,").click();
    await page.getByLabel("Storage").fill("9000");
    expect(await lines(page)).toEqual([
      ["Medium database", "€103.95"],
      ["Storage", "–"],
      ["1 copy", "–"],
      ["Backups for 7 days", "Included"],
      ["Total a month", "€103.95 without storage and copies"],
      ["Left of the Tariffs budget", "–"],
    ]);
    await expect(cost(page)).not.toContainText("an hour");
  });

  test("a price that changed shows both totals, and asks for a second press", async ({
    page,
  }) => {
    await page.getByLabel("Name").fill("tariffs-prod");
    await choose(page, /Dublin, -€5.09 a month/);
    await button(page, "Create database").click();
    await expect(button(page, "Create at the new price")).toBeFocused();
    await expect(cost(page)).toContainText("From €121.86 to €128.73");
    await expect(spoken(page)).toHaveText(
      "The price changed from €121.86 to €128.73 a month.",
    );
    await expect(page.getByLabel("Name")).toHaveValue("tariffs-prod");
    await parity(page).toHold("axe", { include: "#app" });

    await button(page, "Create at the new price").click();
    await expect(page.getByText("tariffs-prod is being created")).toBeVisible();
    await expect(
      page.locator("#app").getByText("€128.73 a month."),
    ).toBeVisible();
  });

  test("a request that fails keeps the form", async ({ page }) => {
    await page.getByLabel("Name").fill("tariffs-prod");
    await offline(page, true);
    await button(page, "Create database").click();
    await expect(page.getByText("The database wasn't created")).toBeVisible();
    await offline(page, false);
    await button(page, "Create database").click();
    await expect(page.getByText("tariffs-prod is being created")).toBeVisible();
    await button(page, "Create another").click();
    await expect(page.getByLabel("Name")).toBeFocused();
  });

  test("the form works without prices", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "onLine", {
        configurable: true,
        get: () => "isOnline" in window,
      });
    });
    await page.reload();
    await expect(cost(page)).toContainText("The prices weren't loaded");
    await expect(
      page.getByRole("radio", { name: "1 copy", exact: true }),
    ).toBeVisible();
    await parity(page).toHold("axe", { include: "#app" });
    await page.evaluate(() => {
      Object.assign(window, { isOnline: true });
    });
    await page.getByLabel("Name").fill("tariffs-prod");
    await button(page, "Try again").click();
    await expect(cost(page)).toContainText("€126.95");
    await expect(page.locator(":focus")).toBeVisible();
  });

  test("the panel sticks only while all of it fits", async ({ page }) => {
    const top = () =>
      cost(page).evaluate((node) => node.getBoundingClientRect().top);
    const toEnd = () =>
      page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

    await page.setViewportSize({ width: 1280, height: 400 });
    await toEnd();
    await expect.poll(top).toBe(16);
    await page.setViewportSize({ width: 1280, height: 240 });
    await toEnd();
    await expect.poll(top).toBeLessThan(0);
  });

  test("on a phone the cost stands above the button", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    const [panel, backups, send] = await Promise.all([
      cost(page).boundingBox(),
      page.getByText("90 days,").boundingBox(),
      button(page, "Create database").boundingBox(),
    ]);
    if (!panel || !backups || !send) throw new Error("no box");
    expect(panel.y).toBeGreaterThan(backups.y + backups.height);
    expect(send.y).toBeGreaterThan(panel.y + panel.height);
  });
});
