import AxeBuilder from "statius/axe";
import { expect, test } from "./helpers/host";

const box = ".bx--command-palette .bx--modal-container";

test("has no accessibility violations in any state", async ({ page }) => {
  await page.goto("/command-palette.html");
  const field = page.getByRole("combobox");
  const scan = async () => {
    const { violations } = await new AxeBuilder({ page })
      .include(".bx--command-palette")
      .analyze();
    expect(violations).toEqual([]);
  };
  await expect(page.getByRole("option").first()).toBeVisible();
  await scan();
  await field.fill("inst");
  await scan();
  await field.fill("zzzz");
  await expect(page.getByText('Nothing found for "zzzz".')).toBeVisible();
  await scan();
  await field.fill("restart");
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("option", { name: "accounts-api" }),
  ).toBeVisible();
  await scan();
});

test("keeps what loaded while it fades out", async ({ page }) => {
  await page.goto("/command-palette.html");
  await page.getByRole("combobox").fill("worker");
  await expect(page.getByRole("option").first()).toContainText("worker");
  const gray = page.locator(".bx--command-palette__waiting");
  await expect(gray).toHaveCount(0);

  await page.evaluate(() => {
    const list = document.querySelector(".bx--command-palette__list") as Node;
    new MutationObserver(() => {
      if (document.querySelector(".bx--command-palette__waiting")) {
        document.title = "gray";
      }
    }).observe(list, { childList: true, subtree: true });
  });
  await page.keyboard.press("Escape");
  await expect(page.locator(box)).toBeHidden();
  expect(await page.title()).not.toBe("gray");
});

test("shows the active command again when it goes back from a step", async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 360 });
  await page.goto("/command-palette.html");
  const active = page.getByRole("option", { selected: true });
  await expect(active).toBeVisible();
  for (let i = 0; i < 30; i++) {
    if ((await active.textContent())?.includes("Restart")) break;
    await page.keyboard.press("ArrowDown");
  }
  const isInView = () =>
    active.evaluate((option) => {
      const list = option.closest('[role="listbox"]') as HTMLElement;
      const [a, b] = [option, list].map((node) => node.getBoundingClientRect());
      return (
        list.scrollTop > 0 && a.top >= b.top - 1 && a.bottom <= b.bottom + 1
      );
    });
  await expect.poll(isInView).toBe(true);

  await page.keyboard.press("Enter");
  await expect(active).toContainText("worker-fra-01");
  await page.keyboard.press("Escape");
  await expect(active).toContainText("Restart");
  await expect.poll(isInView).toBe(true);
});

test("no row moves while a group loads", async ({ page }) => {
  await page.goto("/command-palette.html?state=wait");
  const row = page.getByRole("option", {
    name: "Create an instance",
    exact: false,
  });
  const before = await page.locator(box).boundingBox();

  await page.getByRole("combobox").fill("inst");
  await expect(page.getByRole("group", { name: "Resources" })).toBeVisible();
  expect(await page.locator(box).boundingBox()).toEqual(before);
  await expect(row.first()).toBeVisible();

  await page.getByRole("combobox").fill("no such name");
  await expect(row).toHaveCount(0);
  expect(await page.locator(box).boundingBox()).toEqual(before);
});

test("Enter follows the link of a page, and focus goes back", async ({
  page,
}) => {
  await page.goto("/command-palette.html?closed");
  const opener = page.getByRole("button", { name: "Search" });
  await opener.click();
  await expect(page.getByRole("combobox")).toBeFocused();

  await page.keyboard.type("bucket");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#buckets$/);
  await expect(page.locator(box)).toBeHidden();
  await expect(opener).toBeFocused();
});

test("the active row stays in view", async ({ page }) => {
  await page.goto("/command-palette.html");
  const last = page.getByRole("option", { name: "All 4 docs" });
  await expect(last).not.toBeInViewport();
  for (let i = 0; i < 5; i++) await page.keyboard.press("PageDown");
  await expect(last).toHaveAttribute("aria-selected", "true");
  await expect(last).toBeInViewport({ ratio: 1 });

  for (let i = 0; i < 5; i++) await page.keyboard.press("PageUp");
  await expect(page.getByText("Recent", { exact: true })).toBeInViewport();
});

test("fills the window of a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto("/command-palette.html");
  await expect(page.getByRole("option").first()).toBeVisible();
  await expect
    .poll(() => page.locator(box).boundingBox())
    .toEqual({ x: 0, y: 0, width: 390, height: 700 });
});

test("a command hands the focus to the question it opens", async ({ page }) => {
  await page.goto("/command-palette.html?query=delete");
  await page.keyboard.press("Enter");
  await expect(page.locator(box)).toBeHidden();
  const question = page.getByRole("alertdialog");
  await expect(question.getByRole("button", { name: "Cancel" })).toBeFocused();
});
