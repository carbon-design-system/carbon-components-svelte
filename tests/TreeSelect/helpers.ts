import { screen } from "@testing-library/svelte";
import { user } from "../utils/user";

/** The trimmed names of the rendered tree items, in DOM order. */
export function treeItemNames() {
  return screen.queryAllByRole("treeitem").map((item) => {
    const labelId = item.getAttribute("aria-labelledby");
    const label = labelId ? document.getElementById(labelId) : item;
    return label?.textContent?.trim();
  });
}

/** The name and the second line of each option a search lists. */
export function foundOptions() {
  return screen.queryAllByRole("option").map((option) => {
    const name = option.querySelector(".bx--list-box__option-text");
    const place = option.querySelector(".bx--list-box__option-description");
    return name
      ? [name.textContent?.trim(), place?.textContent?.trim()]
      : [option.textContent?.trim()];
  });
}

/** Focuses the combobox and opens it with the keyboard. */
export async function openWithKeyboard() {
  const field = screen.getByRole("combobox");
  field.focus();
  await user.keyboard("{ArrowDown}");
  return field;
}
