import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const picker = (page: Page) => page.getByTestId("picker");
const boxOf = async (page: Page, name: string) => {
  const box = await picker(page)
    .getByLabel(name, { exact: true })
    .boundingBox();
  if (!box) throw new Error(`no ${name}`);
  return box;
};

test.describe("RecurrencePicker", () => {
  test("puts two fields side by side, and the weekdays in one row as wide as them", async ({
    page,
  }) => {
    await page.goto(
      "/recurrence-picker.html?value=FREQ%3DWEEKLY%3BINTERVAL%3D2%3BBYDAY%3DTU,TH%3BUNTIL%3D20270630",
    );
    const unit = await boxOf(page, "Unit");
    const every = await boxOf(page, "Every");
    expect(every.y).toBe(unit.y);
    const ends = await boxOf(page, "Ends");
    const until = await boxOf(page, "Last day");
    expect(until.y).toBe(ends.y);
    expect(until.width).toBe(ends.width);

    const days = picker(page).getByRole("toolbar").getByRole("button");
    await expect(days).toHaveCount(7);
    const first = await days.first().boundingBox();
    const last = await days.last().boundingBox();
    if (!(first && last)) throw new Error("no days");
    expect(first.y).toBe(last.y);
    expect(
      Math.abs(last.x + last.width - (unit.x + unit.width)),
    ).toBeLessThanOrEqual(1);
  });

  test("picks the last day from the calendar in a Modal", async ({ page }) => {
    await page.goto("/recurrence-picker.html");
    await page.getByRole("button", { name: "Open modal" }).click();
    const modal = page.getByRole("dialog", { name: "Repeat event" });
    await modal.getByLabel("Repeats").selectOption("daily");
    await modal.getByLabel("Ends").selectOption("until");
    await expect(page.getByTestId("modal-value")).toHaveText(
      "FREQ=DAILY;UNTIL=20261215",
    );

    await modal.getByLabel("Last day").click();
    await page.getByRole("gridcell", { name: /December 18, 2026/ }).click();
    await expect(page.getByTestId("modal-value")).toHaveText(
      "FREQ=DAILY;UNTIL=20261218",
    );
  });

  test("fits a phone, with a reason below its date", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(
      "/recurrence-picker.html?freeze&value=FREQ%3DWEEKLY%3BINTERVAL%3D2%3BBYDAY%3DTU,TH&start=2026-12-03",
    );
    await expect(
      picker(page).getByText("Left out: Year-end freeze").first(),
    ).toBeVisible();
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
    const [day, note] = await Promise.all([
      picker(page).getByText("Tue, Dec 29").boundingBox(),
      picker(page).getByText("Left out: Year-end freeze").first().boundingBox(),
    ]);
    if (!(day && note)) throw new Error("no layout");
    expect(note.y).toBeGreaterThanOrEqual(day.y + day.height);
  });

  test("has no axe findings", async ({ page }) => {
    await page.goto(
      "/recurrence-picker.html?freeze&value=FREQ%3DWEEKLY%3BINTERVAL%3D2%3BBYDAY%3DTU,TH&start=2026-12-03",
    );
    await expect(picker(page).getByRole("status")).toBeVisible();
    await parity(page).toHold("axe", { include: "#app" });
  });
});
