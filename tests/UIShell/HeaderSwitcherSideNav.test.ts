import { render, screen } from "@testing-library/svelte";
import { matchWords } from "carbon-components-svelte/utils/match-words.js";
import type { ComponentProps } from "svelte";
import { user } from "../utils/user";
import HeaderSwitcherSideNav from "./HeaderSwitcherSideNav.test.svelte";

const items = ["Finance Europe", "Finance Spain", "Retail Italy"].map(
  (text, i) => ({ id: `a${i}`, text, href: undefined as string | undefined }),
);

type Props = Partial<ComponentProps<HeaderSwitcherSideNav>>;

const setup = ({ switcher, ...rest }: Props = {}) =>
  render(HeaderSwitcherSideNav, {
    selectedId: "a0",
    ...rest,
    switcher: { labelText: "Account", items, ...switcher },
  });

const row = () => screen.getByRole("button", { name: /^Account, / });
const navOpen = () => screen.getByTestId("nav-open").textContent;

describe("HeaderSwitcher in a SideNav", () => {
  it("has the label and the name of the item in its own name", async () => {
    const { rerender } = setup();
    expect(row()).toHaveAccessibleName("Account, Finance Europe");

    await rerender({ selectedId: undefined });
    expect(row()).toHaveAccessibleName("Account, Switch account");
  });

  it("stays open while the reader uses the rest of the nav", async () => {
    setup();
    await user.click(row());
    expect(screen.getByRole("listbox")).toHaveFocus();

    await user.tab();
    expect(screen.getByRole("link", { name: "Overview" })).toHaveFocus();
    await user.click(screen.getByRole("navigation"));
    expect(row()).toHaveAttribute("aria-expanded", "true");
  });

  it("closes with a choice, and keeps the nav open", async () => {
    const onClose = vi.fn();
    setup({ onClose });
    await user.click(row());
    await user.click(screen.getByRole("option", { name: "Retail Italy" }));

    expect(row()).toHaveAccessibleName("Account, Retail Italy");
    expect(row()).toHaveAttribute("aria-expanded", "false");
    expect(row()).toHaveFocus();
    expect(onClose.mock.calls[0][0].detail).toEqual({ trigger: "select" });
    expect(navOpen()).toBe("true");
  });

  it.each(["the list", "a page"])(
    "closes with Escape on %s, and the nav with the next one",
    async (place) => {
      setup();
      await user.click(row());
      if (place === "a page") await user.tab();

      await user.keyboard("{Escape}");
      expect(row()).toHaveAttribute("aria-expanded", "false");
      expect(navOpen()).toBe("true");

      await user.keyboard("{Escape}");
      expect(navOpen()).toBe("false");
    },
  );

  it("clears the search with the first Escape", async () => {
    setup({ switcher: { search: matchWords, searchThreshold: 1 } });
    await user.click(row());
    await user.keyboard("ital{Escape}");
    expect(screen.getAllByRole("option")).toHaveLength(items.length);
    expect(row()).toHaveAttribute("aria-expanded", "true");
  });

  it("closes with the side nav", async () => {
    const { rerender } = setup();
    await user.click(row());
    await rerender({ isOpen: false });
    await rerender({ isOpen: true });
    expect(row()).toHaveAttribute("aria-expanded", "false");
  });

  it("leaves the nav open when a link is canceled", async () => {
    setup({
      onSelect: (event) => event.preventDefault(),
      switcher: {
        items: items.map((item) => ({ ...item, href: `#${item.id}` })),
      },
    });
    await user.click(row());
    await user.click(screen.getByRole("option", { name: "Retail Italy" }));
    expect(navOpen()).toBe("true");
    expect(row()).toHaveAttribute("aria-expanded", "true");
  });

  it("isn't in a rail", () => {
    setup({ rail: true });
    expect(screen.queryByText("Finance Europe")).not.toBeInTheDocument();
  });
});
