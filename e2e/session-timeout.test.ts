import { type Page, test as pageTest } from "statius/test";
import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";

const question = (page: Page) =>
  page.getByRole("alertdialog", { name: "Are you still there?" });
const signIn = (page: Page) =>
  page.getByRole("alertdialog", { name: "Sign in again" });

test.describe("SessionTimeoutModal", () => {
  test.describe("before the end", () => {
    test.beforeEach(async ({ page }) => {
      await page.goto("/session-timeout.html?expiresIn=90000&extend=fail");
      await question(page).getByRole("button", { name: "Stay" }).last().click();
      await expect(question(page)).toContainText("That didn't work.");
    });
    testAxeInThemes();
  });

  test.describe("after the end", () => {
    test.beforeEach(async ({ page }) => {
      await page.goto("/session-timeout.html?expiresIn=-1000");
      await expect(signIn(page)).toBeVisible();
    });
    testAxeInThemes();
  });

  test("takes the focus along, and gives it back", async ({ page }) => {
    await page.goto("/session-timeout.html?expiresIn=122000");
    const supplier = page.getByLabel("Supplier");
    await supplier.focus();
    await expect(question(page)).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Stay signed in", exact: true }),
    ).toBeFocused();

    await page.getByRole("button", { name: "Sign out" }).click();
    const password = signIn(page).getByLabel("Password", { exact: true });
    await expect(password).toBeFocused();
    await page.mouse.click(5, 5);
    await page.keyboard.press("Escape");
    await expect(password).toBeFocused();

    await page.keyboard.type("wrong");
    await page.keyboard.press("Enter");
    await expect(signIn(page)).toContainText("This password is wrong.");
    await password.fill("right");
    await page.keyboard.press("Enter");
    await expect(signIn(page)).toBeHidden();
    await expect(supplier).toBeFocused();
  });

  pageTest("asks and answers in every tab", async ({ context }) => {
    const open = async () => {
      const page = await context.newPage();
      await page.goto("/session-timeout.html?expiresIn=60000&channel=tabs");
      await expect(question(page)).toBeVisible();
      return page;
    };
    const here = await open();
    const there = await open();

    await here
      .getByRole("button", { name: "Stay signed in", exact: true })
      .click();
    await expect(question(here)).toBeHidden();
    await expect(question(there)).toBeHidden();

    await here.evaluate(() => window.__timer.signOut());
    await expect(signIn(there)).toBeVisible();
    await there.getByLabel("Password", { exact: true }).fill("right");
    await there.getByRole("button", { name: "Sign in" }).click();
    await expect(signIn(there)).toBeHidden();
    await expect(signIn(here)).toBeHidden();
    await expect(here.getByTestId("log")).toHaveText(
      "warn,extend,expire:signout:false",
    );
    await expect(there.getByTestId("log")).toHaveText(
      "warn,expire:signout:true,signin",
    );
  });
});

declare global {
  interface Window {
    __timer: { signOut: () => void };
  }
}
