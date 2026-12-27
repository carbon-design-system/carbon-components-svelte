import { expect, test } from "./helpers/host";
import { pickerA11y } from "./helpers/intl-picker";

pickerA11y({
  component: "LanguagePicker",
  name: "Language",
  modalName: "Modal language",
  open: (page, query) => page.goto(`/language-picker.html?${query}`),
});

test("LanguagePicker names its options for assistive technology", async ({
  page,
}) => {
  await page.goto("/language-picker.html");
  await page.getByRole("combobox", { name: "Language", exact: true }).click();

  const tree = await page.getByRole("listbox").ariaSnapshot();
  // Flags, code badges and tags are decoration: no unnamed image or bare
  // code in the tree.
  expect(tree).not.toMatch(/img/);
  expect(tree).toMatch(/option "Afrikaans"/);
  expect(tree).toMatch(/option "Arabic العربية"/);
  expect(tree).not.toMatch(/option "Arabic العربية ar"/);
});
