import { render, screen, within } from "@testing-library/svelte";
import { tick } from "svelte";
import { user } from "../utils/user";
import Fixture from "./HeaderNavMenubar.test.svelte";

const link = (name: string) => screen.getByRole("link", { name });
const button = () => screen.getByRole("button", { name: "Menu" });

describe.each([
  { container: "HeaderNav", side: false },
  { container: "HeaderSideNavItems", side: true },
])("$container links", ({ side }) => {
  const props = { side, links: true };

  it("renders lists of links and a button in place of the menu roles", async () => {
    const { container } = render(Fixture, { props });
    await tick();

    expect(
      container.querySelector(
        '[role^="menu"], [role="none"], [aria-haspopup], [tabindex], [aria-orientation]',
      ),
    ).toBeNull();
    expect(link("Link 1").closest("ul")).toBe(button().closest("ul"));

    const list = document.getElementById(
      button().getAttribute("aria-controls") ?? "",
    );
    expect(list?.tagName).toBe("UL");
    expect(
      within(list as HTMLElement)
        .getAllByRole("link")
        .map((item) => item.textContent?.trim()),
    ).toEqual(["Menu Item 1", "Menu Item 2"]);
  });

  it.each(["{Enter}", " "])(
    "opens and closes on %j with focus on the button",
    async (key) => {
      render(Fixture, { props });
      button().focus();

      await user.keyboard(key);
      expect(button()).toHaveAttribute("aria-expanded", "true");
      expect(button()).toHaveFocus();

      await user.keyboard(key);
      expect(button()).toHaveAttribute("aria-expanded", "false");
      expect(button()).toHaveFocus();
    },
  );

  it("closes with Escape in the list and focuses the button", async () => {
    render(Fixture, { props });
    await user.click(button());
    await user.tab();
    expect(link("Menu Item 1")).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(button()).toHaveAttribute("aria-expanded", "false");
    expect(button()).toHaveFocus();
  });

  it("closes when Shift+Tab leaves the button", async () => {
    const onClose = vi.fn();
    render(Fixture, { props: { ...props, onClose } });
    await user.click(button());

    await user.tab({ shift: true });
    expect(link("Link 1")).toHaveFocus();
    expect(button()).toHaveAttribute("aria-expanded", "false");
    expect(onClose).toHaveBeenCalledExactlyOnceWith("Menu", "blur");
  });

  it("moves with the arrow keys", async () => {
    render(Fixture, { props });
    link("Link 1").focus();

    await user.keyboard(side ? "{ArrowDown}" : "{ArrowRight}");
    expect(button()).toHaveFocus();
    await user.keyboard(side ? "{ArrowRight}" : "{ArrowDown}");
    expect(link("Menu Item 1")).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(link("Menu Item 2")).toHaveFocus();
  });

  it("leaves typed characters alone", async () => {
    render(Fixture, { props });
    link("Link 1").focus();
    await user.keyboard("m");
    expect(link("Link 1")).toHaveFocus();

    await user.click(button());
    link("Menu Item 1").focus();
    await user.keyboard("m");
    expect(link("Menu Item 1")).toHaveFocus();
  });

  it("marks the button when the current page is in its list", () => {
    render(Fixture, { props: { ...props, current: "Menu Item 2" } });

    expect(link("Menu Item 2")).toHaveAttribute("aria-current", "page");
    expect(button()).toHaveAttribute("aria-current", "true");
  });
});
