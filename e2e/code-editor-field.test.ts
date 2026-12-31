import { expect, test } from "./helpers/host";
import { setTheme } from "./helpers/page";
import { parity } from "./helpers/parity";

test("an error on submit goes to the code and leaves its caret @webkit", async ({
  page,
}) => {
  await page.goto("/code-editor-field.html?view=form");
  const code = page.getByLabel("Alert rule");
  await code.evaluate((el) => {
    if (el instanceof HTMLTextAreaElement) el.setSelectionRange(40, 40);
  });
  await page.getByRole("button", { name: "Save" }).click();
  await expect(code).toBeFocused();
  await expect(page.getByRole("alert")).toHaveText(
    "payments-eu already has a rule group “ledger”",
  );
  expect(
    await code.evaluate((el) =>
      el instanceof HTMLTextAreaElement ? el.selectionStart : null,
    ),
  ).toBe(40);
});

test("a height of 100% has room for the label and the error @webkit", async ({
  page,
}) => {
  await page.goto("/code-editor-field.html?view=fills");
  const { pane, error, frame } = await page
    .getByRole("alert")
    .evaluate((alert) => {
      const bottom = (el: Element | null | undefined) =>
        el?.getBoundingClientRect().bottom ?? Number.NaN;
      const item = alert.closest(".bx--form-item");
      return {
        pane: bottom(item?.parentElement),
        error: bottom(alert),
        frame:
          item?.querySelector(".bx--code-editor")?.getBoundingClientRect()
            .height ?? 0,
      };
    });
  expect(error).toBeLessThanOrEqual(pane + 0.5);
  expect(error).toBeGreaterThan(pane - 8);
  expect(frame).toBeGreaterThan(200);
});

for (const theme of ["white", "g100"]) {
  test(`its states have no accessibility violations in ${theme}`, async ({
    page,
  }) => {
    await page.goto("/code-editor-field.html");
    await setTheme(page, theme);
    await parity(page).toHold("axe", {
      include: "#app",
      exclude: ".bx--form__helper-text--disabled",
    });
  });
}

test("the keyboard scrolls the code of a disabled field @webkit", async ({
  page,
}) => {
  await page.goto("/code-editor-field.html");
  const code = page.getByRole("group", { name: "Disabled" });
  await code.focus();
  await page.keyboard.press("End");
  await expect
    .poll(() => code.evaluate((el) => el.scrollTop))
    .toBeGreaterThan(0);
});
