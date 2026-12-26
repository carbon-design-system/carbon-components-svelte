import { render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { user } from "../utils/user";
import MenuShortcutVariant from "./MenuShortcutVariant.test.svelte";

const variants = () =>
  [...document.querySelectorAll(".bx--kbd")].map((kbd) =>
    kbd.classList.contains("bx--kbd--soft") ? "soft" : "muted",
  );

describe("shortcutVariant", () => {
  it.each([
    ["Menu", 1],
    ["ContextMenu", 2],
    ["OverflowMenu", 2],
    ["MenuButton", 1],
    ["ComboButton", 1],
  ])("reaches each item of a %s, also when it changes", async (menu, count) => {
    const { rerender } = render(MenuShortcutVariant, { menu });
    await tick();
    expect(variants()).toEqual(Array(count).fill("muted"));

    await rerender({ shortcutVariant: "soft" });
    expect(variants()).toEqual(Array(count).fill("soft"));
  });

  it("reaches a submenu of a Menu", async () => {
    render(MenuShortcutVariant, { menu: "Menu", shortcutVariant: "soft" });
    await tick();
    screen.getByRole("menuitem", { name: "Export" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(variants()).toEqual(["soft", "soft"]);
  });
});
