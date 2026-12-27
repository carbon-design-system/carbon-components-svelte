import { screen } from "@testing-library/svelte";
import { user } from "../utils/user";

export function getSelectedIds() {
  return JSON.parse(screen.getByTestId("selected-ids").textContent || "[]");
}

export function rightClick(target: Element) {
  return user.pointer({
    target,
    coords: { x: 100, y: 100 },
    keys: "[MouseRight]",
  });
}
