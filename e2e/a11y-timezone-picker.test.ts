import { expect, test } from "./helpers/host";
import { pickerA11y } from "./helpers/intl-picker";

pickerA11y({
  component: "TimezonePicker",
  name: "Time zone",
  modalName: "Modal time zone",
  open: (page, query) => page.goto(`/timezone-picker.html?${query}`),
});

test("TimezonePicker names its options for assistive technology", async ({
  page,
}) => {
  await page.goto("/timezone-picker.html");
  await page.getByRole("combobox", { name: "Time zone", exact: true }).click();

  const tree = await page.getByRole("listbox").ariaSnapshot();
  // Flags, code badges and tags are decoration: no unnamed image or bare
  // code in the tree.
  expect(tree).not.toMatch(/img/);
  expect(tree).toMatch(/group "Africa"/);
  expect(tree).toMatch(/option "Abidjan Greenwich Mean Time UTC\+00:00"/);
});
