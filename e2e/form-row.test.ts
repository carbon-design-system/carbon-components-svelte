import { type Locator, type Page, test as phone } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

type Box = { x: number; y: number; width: number; height: number };

async function boxOf(page: Page, testId: string, selector: string) {
  const box = await page
    .getByTestId(testId)
    .locator(selector)
    .first()
    .boundingBox();
  if (!box) throw new Error(`no box for ${selector}`);
  return box;
}

const middle = (box: Box) => box.y + box.height / 2;
const bottom = (box: Box) => box.y + box.height;

test.describe("FormRow", () => {
  test("puts labels, fields and a checkbox on shared lines", async ({
    page,
  }) => {
    await page.goto("/form-row.html");
    const combo = await boxOf(page, "labels", ".bx--combo-box");
    const text = await boxOf(page, "labels", ".bx--text-input-wrapper input");
    expect(Math.abs(combo.y - text.y)).toBeLessThanOrEqual(0.5);

    const labels = await Promise.all(
      [".bx--list-box__wrapper > label", ".bx--text-input-wrapper label"].map(
        (selector) => boxOf(page, "labels", selector),
      ),
    );
    expect(labels[0].height).toBeGreaterThan(labels[1].height);
    expect(Math.abs(bottom(labels[0]) - bottom(labels[1]))).toBeLessThanOrEqual(
      0.5,
    );

    const host = await boxOf(page, "checks", "input.bx--text-input");
    const checkbox = await boxOf(page, "checks", ".bx--checkbox-label");
    expect(Math.abs(middle(host) - middle(checkbox))).toBeLessThanOrEqual(1);

    const select = await boxOf(page, "controls", "select");
    const toggle = await boxOf(page, "controls", ".bx--toggle__switch");
    const slider = await boxOf(page, "controls", ".bx--slider-container");
    expect(Math.abs(middle(select) - middle(toggle))).toBeLessThanOrEqual(0.5);
    expect(Math.abs(middle(select) - middle(slider))).toBeLessThanOrEqual(0.5);
  });

  test("an error moves nothing", async ({ page }) => {
    await page.goto("/form-row.html");
    // The click scrolls the page, so measure from the row above.
    const distance = async () => {
      const above = await boxOf(page, "labels", ".bx--text-input-wrapper");
      const below = await boxOf(page, "checks", ".bx--text-input-wrapper");
      return below.y - above.y;
    };
    const before = await distance();

    await page.getByRole("button", { name: "Create" }).click();
    await expect(page.getByText("Enter six digits.")).toBeVisible();

    expect(await distance()).toBe(before);
  });

  /** The top of each label in the section of a row, from the row's top. */
  const labelTops = (page: Page, row: string) =>
    page.getByTestId(row).evaluate((node) => {
      const start = node.getBoundingClientRect().top;
      const labels = node.parentElement?.querySelectorAll(
        "label.bx--label, legend",
      );
      return Array.from(labels ?? [], (label) => [
        label.textContent?.trim(),
        Math.round(label.getBoundingClientRect().top - start),
      ]);
    });

  for (const width of [360, 800]) {
    test(`an error in place of a helper text moves nothing, ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 1400 });
      await page.goto("/form-row.html?helper");
      const before = await labelTops(page, "helper");
      expect(before).toHaveLength(7);
      await page.getByRole("button", { name: "Create" }).click();
      const errors = page.getByTestId("helper").getByText("Choose one.");
      await expect(errors).toHaveCount(4);
      expect(await labelTops(page, "helper")).toEqual(before);
    });
  }

  for (const width of [360, 800]) {
    test(`an error of a group or over tags moves nothing, ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 1400 });
      await page.goto("/form-row.html?tags");
      const row = page.getByTestId("tags");
      const before = await labelTops(page, "tags");
      expect(before).toHaveLength(8);
      const field = await boxOf(page, "tags", ".bx--list-box");
      const tags = await boxOf(page, "tags", ".bx--multi-select__tags");
      expect(tags.y).toBeGreaterThanOrEqual(bottom(field));

      await page.getByRole("button", { name: "Create" }).click();
      await expect(row.getByText("Choose one.").first()).toBeVisible();
      expect(await labelTops(page, "tags")).toEqual(before);
    });
  }

  test("puts each message under its field", async ({ page }) => {
    await page.goto("/form-row.html?messages");
    const fields = [
      [".bx--number input", "Enter 1 to 100"],
      ["select", "For reports"],
      [".bx--time-picker input", "Enter a time"],
    ];
    const row = await boxOf(page, "messages", ".bx--form-row__fields");
    for (const [selector, text] of fields) {
      const field = await boxOf(page, "messages", selector);
      const message = await page.getByText(text).boundingBox();
      expect(message?.x).toBe(field.x);
      expect(message?.y).toBeGreaterThanOrEqual(bottom(field));
      // A time field is as wide as a time.
      if (!selector.includes("time-picker"))
        expect(Math.abs(field.width - (row.width - 64) / 3)).toBeLessThan(1);
    }
  });

  test("gives each field a row in a narrow container", async ({ page }) => {
    await page.goto("/form-row.html?narrow");
    const host = await boxOf(page, "checks", "input.bx--text-input");
    const port = await boxOf(page, "checks", ".bx--number input");
    expect(port.x).toBe(host.x);
    expect(port.y).toBeGreaterThan(bottom(host));
  });

  for (const messages of ["none", "helper", "error"]) {
    test(`keeps the space below a group, messages: ${messages}`, async ({
      page,
    }) => {
      /** Each item of the row, the group's message and what comes after. */
      const measure = (width: number) =>
        page
          .setViewportSize({ width, height: 1400 })
          .then(() => page.goto(`/form-row.html?groups=${messages}`))
          .then(() =>
            page.getByTestId("group-one").evaluate((row) => {
              const box = (node: Element | null | undefined) => {
                const rect = node?.getBoundingClientRect();
                return { top: rect?.top ?? 0, bottom: rect?.bottom ?? 0 };
              };
              const items = [
                ...(row.querySelector(".bx--form-row__fields")?.children ?? []),
              ];
              const [radios, name, checkboxes, subject] = items.map((item) => {
                const parts = item.querySelectorAll(
                  "fieldset, label.bx--label, input.bx--text-input, .bx--form__helper-text",
                );
                return {
                  top: box(parts[0]).top,
                  bottom: box(parts[parts.length - 1]).bottom,
                };
              });
              const helper = row.querySelector(".bx--form__helper-text");
              const after = document
                .querySelector("[data-testid=after]")
                ?.closest(".bx--form-item");
              return {
                radios,
                name,
                checkboxes,
                subject,
                after: box(after),
                helperIsBelow:
                  !helper ||
                  box(helper).top >= box(row.querySelector("fieldset")).bottom,
              };
            }),
          );

      const wide = await measure(800);
      expect(wide.helperIsBelow).toBe(true);
      expect(wide.name.top).toBeCloseTo(wide.radios.top, 0);
      expect(wide.subject.top).toBeCloseTo(wide.checkboxes.top, 0);
      expect(wide.checkboxes.top - wide.radios.bottom).toBeCloseTo(32, 0);
      expect(wide.after.top - wide.checkboxes.bottom).toBeCloseTo(32, 0);

      const narrow = await measure(360);
      expect(narrow.name.top - narrow.radios.bottom).toBeCloseTo(32, 0);
      expect(narrow.checkboxes.top - narrow.name.bottom).toBeCloseTo(32, 0);
      expect(narrow.subject.top - narrow.checkboxes.bottom).toBeCloseTo(32, 0);
    });
  }

  for (const width of ["wide", "narrow"]) {
    test(`a long error keeps clear of the next label, ${width}`, async ({
      page,
    }) => {
      await page.goto(`/form-row.html?long&${width}`);
      const close = await page.getByTestId("long").evaluate((row) => {
        const parts = row.parentElement?.querySelectorAll(
          ".bx--label, .bx--checkbox-label, .bx--form-requirement",
        );
        const boxes = Array.from(parts ?? [], (part) => {
          const text = document.createRange();
          text.selectNodeContents(part);
          return { part, box: text.getBoundingClientRect() };
        }).filter(({ box }) => box.height > 0);
        return boxes
          .filter(({ part }) => part.matches(".bx--form-requirement"))
          .flatMap(({ box: message }) =>
            boxes
              .filter(
                ({ part, box }) =>
                  !part.matches(".bx--form-requirement") &&
                  box.top > message.top &&
                  box.left < message.right &&
                  box.right > message.left &&
                  box.top - message.bottom < 8,
              )
              .map(({ part }) => part.textContent?.trim()),
          );
      });
      expect(close).toEqual([]);
    });
  }

  test("opens a menu over the row below", async ({ page }) => {
    await page.goto("/form-row.html");
    await page.getByLabel(/^Person who approves/).click();
    const option = page.getByRole("option", { name: "Priya Raman" });
    await option.click();
    await expect(page.getByLabel(/^Person who approves/)).toHaveValue(
      "Priya Raman",
    );
  });

  test("has no violations", async ({ page }) => {
    await page.goto("/form-row.html?side");
    await parity(page).toHold("axe", { include: "#app" });
  });
});

phone.describe("FormRow on a phone", () => {
  phone.use({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 700 },
  });

  phone(
    "a list that fills the screen keeps its own lines",
    async ({ page }) => {
      await page.goto("/form-row.html?sheet");
      const sheet = page.locator(".bx--list-box__wrapper--sheet");
      const layout = () =>
        sheet.evaluate((node) => {
          const top = (selector: string) => {
            const part = node.querySelector(selector);
            return part && part.getBoundingClientRect().top;
          };
          const label = node.querySelector(":scope > label");
          const box = label?.getBoundingClientRect();
          return {
            field: top(":scope > .bx--list-box"),
            label: box && (box.top + box.bottom) / 2,
            bottom: getComputedStyle(node).paddingBottom,
          };
        });
      const open = async (field: Locator) => {
        await field.tap();
        await expect(sheet).toHaveCount(1);
        const found = await layout();
        await page.keyboard.press("Escape");
        await expect(sheet).toHaveCount(0);
        return found;
      };
      const right = { field: 48, label: 24, bottom: "0px" };
      const crane = page.getByLabel("Crane", { exact: true });
      expect.soft(await open(crane), "Dropdown").toEqual(right);
      const approvers = page.getByRole("combobox", { name: "Approvers" });
      expect.soft(await open(approvers), "with tags").toEqual(right);
      const readers = page.getByRole("combobox", { name: "Readers" });
      expect.soft(await open(readers), "ChangedField").toEqual(right);
    },
  );
});
