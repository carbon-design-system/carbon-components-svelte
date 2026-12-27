import { screen } from "@testing-library/svelte";
import { user } from "../utils/user";

export function getInput() {
  const input = screen.getByRole("combobox");
  assert(input instanceof HTMLInputElement);
  return input;
}

export const open = () => user.click(getInput());

export const optionNames = () =>
  screen
    .queryAllByRole("option")
    .map((o) => o.querySelector(".bx--intl-picker__text")?.textContent);

/** Replaces the search text and returns the names it leaves. */
export async function typed(query: string) {
  await user.clear(getInput());
  await user.type(getInput(), query);
  return optionNames();
}
