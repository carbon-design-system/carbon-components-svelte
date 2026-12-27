import { expect, type Page, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const block = (page: Page, id: string) => page.locator(`[data-block="${id}"]`);

async function boxOf(page: Page, id: string) {
  const box = await block(page, id).boundingBox();
  if (!box) throw new Error(`${id} has no box`);
  return box;
}

test.describe("Scheduler", () => {
  test("has no accessibility violations while a block is held", async ({
    page,
  }) => {
    await page.goto("/scheduler.html?held");
    await expect(block(page, "late")).toHaveClass(/--held/);

    await parity(page).toHold("axe", { include: "#app" });
  });

  test("drags a block to another row, where the next one makes room", async ({
    page,
  }) => {
    await page.goto("/scheduler.html");
    await expect(block(page, "late")).toHaveAccessibleName(/14:30 to 15:15/);
    const { x, y, width, height } = await boxOf(page, "late");
    const next = await boxOf(page, "T18");

    await page.mouse.move(x + width / 2, y + height / 2);
    await page.mouse.down();
    // A little into the block that starts at 15:40, so it goes to its start.
    await page.mouse.move(next.x + width / 2 + 8, next.y + height / 2, {
      steps: 4,
    });
    await expect(block(page, "late")).toHaveAccessibleName(
      "Bremen, 27 pallets, 4, 15:40 to 16:25",
    );
    await expect(block(page, "T18")).toHaveAccessibleName(/16:30 to 17:09/);
    await expect(page.locator(".bx--scheduler__origin")).toHaveCount(1);
    await page.mouse.up();

    await expect(page.getByTestId("moves")).toHaveText("late to 4 at 940-985;");
    await expect(block(page, "T18")).toHaveAccessibleName(/16:30 to 17:09/);
    await expect(page.locator(".bx--scheduler__origin")).toHaveCount(0);
  });

  test("puts a dragged block back with Escape", async ({ page }) => {
    await page.goto("/scheduler.html");
    const { x, y, width, height } = await boxOf(page, "late");
    await page.mouse.move(x + width / 2, y + height / 2);
    await page.mouse.down();
    await page.mouse.move(x + width * 3, y + height / 2, { steps: 4 });
    await expect(block(page, "late")).toHaveClass(/--held/);

    await page.keyboard.press("Escape");
    await page.mouse.up();
    await expect(block(page, "late")).toHaveAccessibleName(/14:30 to 15:15/);
    await expect(page.getByTestId("moves")).toHaveText("");
  });

  test("moves toward the start with the right arrow in right-to-left", async ({
    page,
  }) => {
    await page.goto("/scheduler.html?rtl");
    const before = await boxOf(page, "late");
    await block(page, "late").focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowLeft");
    await expect(block(page, "late")).toHaveAccessibleName(/14:35 to 15:20/);
    expect((await boxOf(page, "late")).x).toBeLessThan(before.x);

    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(block(page, "late")).toHaveAccessibleName(/14:25 to 15:10/);
  });

  test("draws a block over a break as long as the open time in it", async ({
    page,
  }) => {
    await page.goto("/scheduler.html?view=shop&held");
    await expect(block(page, "2107")).toHaveAccessibleName(/14:00 to 09:00/);
    const [held, clutch] = [
      await boxOf(page, "2107"),
      await boxOf(page, "1840"),
    ];
    // 5 and 9 hours, and the 16px of the closed days.
    expect(Math.abs((held.width - 16) / 5 - clutch.width / 9)).toBeLessThan(1);
  });

  test("keeps the start of a cut Latin name in a right-to-left page", async ({
    page,
  }) => {
    await page.goto("/scheduler.html");
    await page.evaluate(() => {
      document.documentElement.dir = "rtl";
    });
    const name = page.locator(".bx--scheduler__name-text").first();
    const isStartShown = await name.evaluate((node) => {
      node.textContent = "Conference room on the second floor, east wing";
      const range = document.createRange();
      range.setStart(node.firstChild as Text, 0);
      range.setEnd(node.firstChild as Text, 1);
      const box = node.getBoundingClientRect();
      const first = range.getBoundingClientRect();
      return node.scrollWidth > node.clientWidth && first.left >= box.left - 1;
    });
    expect(isStartShown).toBe(true);
  });
});
