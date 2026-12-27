import { expect, test } from "./helpers/host";
import { pickerA11y } from "./helpers/intl-picker";

pickerA11y({
  component: "CountryPicker",
  name: "Country",
  modalName: "Modal country",
  open: (page, query) => page.goto(`/country-picker.html?${query}`),
});

test("CountryPicker names its options for assistive technology", async ({
  page,
}) => {
  await page.goto("/country-picker.html");
  await page.getByRole("combobox", { name: "Country", exact: true }).click();

  const tree = await page.getByRole("listbox").ariaSnapshot();
  // Flags, code badges and tags are decoration: no unnamed image or bare
  // code in the tree.
  expect(tree).not.toMatch(/img/);
  expect(tree).toMatch(/option "Afghanistan/);
  expect(tree).not.toMatch(/option "AF /);
});
