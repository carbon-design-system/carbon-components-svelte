import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test("the values of fluid fields in one row share a baseline", async ({
  page,
}) => {
  await page.goto("/fluid-baseline.html");
  const values = page.locator(
    "input.bx--text-input, .bx--select-input, .bx--list-box__label, .bx--multi-select__names-text, .bx--time-picker__input-field",
  );
  await expect(values).toHaveCount(8);
  await parity(values).toHold("aligned", {
    edge: "baseline",
    tolerance: 0.25,
  });
});
