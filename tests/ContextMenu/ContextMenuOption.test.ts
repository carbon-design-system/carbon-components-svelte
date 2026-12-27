import { render, screen, waitFor } from "@testing-library/svelte";
import CopyFile from "carbon-icons-svelte/lib/CopyFile.svelte";
import { tick } from "svelte";
import {
  advance,
  setupUser,
  useTransitionClock,
} from "../utils/transition-clock";
import { user } from "../utils/user";
import ContextMenu from "./ContextMenu.test.svelte";
import ContextMenuGroup from "./ContextMenuGroup.test.svelte";
import ContextMenuOptionKeepOpenFixture from "./ContextMenuOption.keepOpen.test.svelte";
import ContextMenuOptionRole from "./ContextMenuOption.role.test.svelte";
import ContextMenuOptionShortcutSlot from "./ContextMenuOption.shortcutSlot.test.svelte";
import ContextMenuOptionSelectableIconBind from "./ContextMenuOptionSelectableIconBind.test.svelte";
import ContextMenuSelection from "./ContextMenuSelection.test.svelte";
import { getSelectedIds } from "./helpers";

describe("ContextMenuGroup", () => {
  it("should toggle option when clicking option that is already selected", async () => {
    render(ContextMenuGroup, {
      props: { selectedIds: ["option1", "option2"] },
    });

    const option1 = screen.getByText("Option 1");
    await user.click(option1);

    expect(getSelectedIds()).toEqual(["option2"]);
  });

  it("should add multiple options when clicking different options", async () => {
    render(ContextMenuGroup, { props: { selectedIds: [] } });

    const option1 = screen.getByText("Option 1");
    const option2 = screen.getByText("Option 2");
    const option3 = screen.getByText("Option 3");

    await user.click(option1);
    await user.click(option2);
    await user.click(option3);

    expect(getSelectedIds()).toEqual(["option1", "option2", "option3"]);
  });
});

describe("ContextMenuOption selection state", () => {
  const getSelectedId = () => screen.getByTestId("selected-id").textContent;

  it("registers an initially selected group option into selectedIds", () => {
    render(ContextMenuSelection);

    expect(getSelectedIds()).toEqual(["date"]);
    expect(
      screen.getByRole("menuitemcheckbox", { name: "Date" }),
    ).toHaveAttribute("aria-checked", "true");
    expect(
      screen.getByRole("menuitemcheckbox", { name: "Name" }),
    ).toHaveAttribute("aria-checked", "false");
  });

  it("selects an initially selected radio option", () => {
    render(ContextMenuSelection);

    expect(getSelectedId()).toBe("grid");
    expect(screen.getByRole("menuitemradio", { name: "Grid" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.getByRole("menuitemradio", { name: "List" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
  });

  it("toggles a group checkbox with Space", async () => {
    render(ContextMenuSelection);

    screen.getByRole("menuitemcheckbox", { name: "Name" }).focus();
    await user.keyboard(" ");

    expect(getSelectedIds()).toEqual(["date", "name"]);
  });

  it("selects a radio option with Enter", async () => {
    render(ContextMenuSelection);

    screen.getByRole("menuitemradio", { name: "List" }).focus();
    await user.keyboard("{Enter}");

    expect(getSelectedId()).toBe("list");
    expect(screen.getByRole("menuitemradio", { name: "List" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.getByRole("menuitemradio", { name: "Grid" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
  });

  it("toggles aria-checked on a plain selectable option", async () => {
    render(ContextMenuOptionRole, { props: { selectable: true } });

    const option = screen.getByRole("menuitemcheckbox");
    expect(option).toHaveAttribute("aria-checked", "false");

    await user.click(option);
    expect(option).toHaveAttribute("aria-checked", "true");

    await user.click(option);
    expect(option).toHaveAttribute("aria-checked", "false");
  });
});

describe("ContextMenuOption does not clobber bound icon and indented props in a selectable group", () => {
  it("keeps the consumer's bound icon and indented unchanged while rendering the checkmark", async () => {
    const { component } = render(ContextMenuOptionSelectableIconBind, {
      props: { indented: false },
    });

    await tick();

    expect(component.icon).toBe(CopyFile);
    expect(component.indented).toBe(false);

    const option = screen.getByRole("menuitemcheckbox", { name: "Option 1" });
    expect(option.querySelector(".bx--menu-option__icon")).toBeInTheDocument();
  });

  it("renders no `indented` attribute on an indented option", () => {
    render(ContextMenuOptionSelectableIconBind);

    expect(
      screen.getByRole("menuitemcheckbox", { name: "Option 1" }),
    ).not.toHaveAttribute("indented");
  });
});

describe("ContextMenuOption keep open on selection", () => {
  const getSelectedId = () => screen.getByTestId("selected-id").textContent;

  it("keeps the menu open when click is prevented and still toggles selection", async () => {
    render(ContextMenuOptionKeepOpenFixture);

    await user.click(screen.getByRole("menuitemcheckbox", { name: "Date" }));

    expect(screen.getAllByRole("menu")[0]).toHaveClass("bx--menu--open");
    expect(getSelectedIds()).toEqual(["date"]);
  });

  it("keeps the submenu open when a radio click is prevented", async () => {
    render(ContextMenuOptionKeepOpenFixture);

    const viewAs = screen.getByRole("menuitem", { name: "View as" });
    await user.hover(viewAs);
    // The flyout opens after the hover delay; selecting before then can't
    // tell a kept-open flyout from one that never opened.
    await waitFor(() =>
      expect(viewAs).toHaveAttribute("aria-expanded", "true"),
    );
    await user.click(screen.getByRole("menuitemradio", { name: "Grid" }));

    expect(getSelectedId()).toBe("grid");
    expect(viewAs).toHaveAttribute("aria-expanded", "true");
  });
});

describe("ContextMenuOption hover transfer to a flush submenu", () => {
  const HOVER_DELAY = 150;
  const user = setupUser();
  useTransitionClock();

  it("keeps the submenu open when the pointer moves onto a submenu option", async () => {
    render(ContextMenu, {
      props: { open: true, withSubmenu: true, x: 100, y: 100 },
    });

    const triggerText = screen.getByText("Option with submenu");
    const trigger = triggerText.closest("li");
    assert(trigger);

    await user.hover(triggerText);
    await advance(HOVER_DELAY);
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    // The submenu option is a DOM descendant of `trigger`, so moving the
    // pointer onto it does not fire `mouseleave` on `trigger` - the same
    // way it wouldn't in a real browser.
    await user.hover(screen.getByText("Submenu option 1"));
    await advance(HOVER_DELAY);

    expect(trigger).toHaveAttribute("aria-expanded", "true");
  });

  it("closes the submenu after the hover delay when the pointer leaves for good", async () => {
    render(ContextMenu, {
      props: { open: true, withSubmenu: true, x: 100, y: 100 },
    });

    const triggerText = screen.getByText("Option with submenu");
    const trigger = triggerText.closest("li");
    assert(trigger);

    await user.hover(triggerText);
    await advance(HOVER_DELAY);
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    await user.hover(screen.getByText("Option 1"));
    await advance(HOVER_DELAY);

    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });
});

describe("ContextMenuOption shortcut slots", () => {
  it.each([
    ["New", "New shortcut"],
    ["Old", "Old shortcut"],
  ])("renders the %s option's shortcut slot", (label, text) => {
    render(ContextMenuOptionShortcutSlot);

    const option = screen.getByRole("menuitem", { name: new RegExp(label) });
    expect(option).toHaveTextContent(text);
    expect(option).not.toHaveTextContent("Ignored");
    expect(screen.getByText(text).parentElement).toHaveClass(
      "bx--menu-option__info",
    );
  });

  it("prefers the shortcutChildren slot over the shortcutText slot", () => {
    render(ContextMenuOptionShortcutSlot);

    expect(screen.getByText("Both new")).toBeInTheDocument();
    expect(screen.queryByText("Both old")).toBeNull();
  });
});
