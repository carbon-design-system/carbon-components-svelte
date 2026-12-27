import { user } from "./user";

export async function shiftClick(element: Element) {
  await user.keyboard("{Shift>}");
  await user.click(element);
  await user.keyboard("{/Shift}");
}
