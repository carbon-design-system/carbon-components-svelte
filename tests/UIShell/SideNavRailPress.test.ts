import { render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { flushMacrotask } from "../utils/flush-macrotask";
import { user } from "../utils/user";
import { setViewportWidth } from "../utils/viewport";
import SideNavRailPress from "./SideNavRailPress.test.svelte";

describe("SideNav railTrigger press", () => {
  const nav = () => screen.getByRole("navigation", { name: "Pages" });
  const compute = () => screen.getByRole("button", { name: "Compute" });
  const isOpen = () => screen.getByRole("status").textContent;
  const expanded = "bx--side-nav--expanded";

  const setup = async (props = {}, width = 1200) => {
    setViewportWidth(width);
    render(SideNavRailPress, { props });
    await flushMacrotask();
  };

  const openOver = async () => {
    await user.click(compute());
    // The click listener outside the nav registers in the next task.
    await flushMacrotask();
    expect(nav()).toHaveClass(expanded, "bx--side-nav--over-page");
    expect(compute()).toHaveAttribute("aria-expanded", "true");
  };

  afterEach(() => setViewportWidth(1024));

  it("opens over the page with the pressed menu, and leaves isOpen", async () => {
    await setup();
    expect(nav()).not.toHaveClass(expanded);

    await openOver();
    expect(isOpen()).toBe("false");
  });

  it("closes on Escape from a link and returns focus to its menu", async () => {
    await setup();
    await openOver();
    await user.tab();
    expect(screen.getByRole("link", { name: "Instances" })).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(nav()).not.toHaveClass(expanded);
    expect(compute()).toHaveFocus();
    expect(compute()).toHaveAttribute("aria-expanded", "false");
  });

  it("closes on a press outside", async () => {
    await setup();
    await openOver();
    await user.click(screen.getByText("On the page"));
    expect(nav()).not.toHaveClass(expanded);
  });

  it("closes when focus moves on to the page", async () => {
    await setup();
    await openOver();
    await user.tab();
    expect(nav()).toHaveClass(expanded);

    screen.getByText("On the page").focus();
    await tick();
    expect(nav()).not.toHaveClass(expanded);
  });

  it("closes when a page is chosen, but not for a new tab", async () => {
    await setup();
    await openOver();
    const link = screen.getByRole("link", { name: "Instances" });

    await user.keyboard("{Meta>}");
    await user.click(link);
    await user.keyboard("{/Meta}");
    expect(nav()).toHaveClass(expanded);

    await user.click(link);
    expect(nav()).not.toHaveClass(expanded);
  });

  it("stays open beside the page from the menu button", async () => {
    await setup();
    await openOver();
    await user.click(screen.getByRole("button", { name: "Open menu" }));

    expect(isOpen()).toBe("true");
    expect(nav()).toHaveClass(expanded);
    expect(nav()).not.toHaveClass("bx--side-nav--over-page");

    await user.click(screen.getByRole("link", { name: "Instances" }));
    await user.click(screen.getByText("On the page"));
    await user.keyboard("{Escape}");
    expect(nav()).toHaveClass(expanded);

    await user.click(screen.getByRole("button", { name: "Close menu" }));
    expect(nav()).not.toHaveClass(expanded);
  });

  it.each([true, false])("starts with isOpen %s as set", async (open) => {
    await setup({ isOpen: open });
    expect(isOpen()).toBe(String(open));
  });

  it("closes on a narrow window and comes back on a wide one", async () => {
    await setup({ isOpen: true });
    setViewportWidth(500);
    await flushMacrotask();
    expect(isOpen()).toBe("false");

    setViewportWidth(1200);
    await flushMacrotask();
    expect(isOpen()).toBe("true");
  });

  it("doesn't keep a nav opened on a narrow window", async () => {
    await setup({}, 500);
    await openOver();
    expect(isOpen()).toBe("true");

    setViewportWidth(1200);
    await flushMacrotask();
    expect(isOpen()).toBe("false");
    expect(nav()).not.toHaveClass(expanded);
  });

  it("shows an item's name in a tooltip while it shows icons only", async () => {
    await setup();
    const tooltip = () => document.querySelector("[data-tooltip-type]");
    await user.tab();
    await user.tab();
    expect(screen.getByRole("link", { name: "Overview" })).toHaveFocus();
    await tick();
    expect(tooltip()).toHaveTextContent("Overview");

    await user.tab();
    expect(tooltip()).toHaveTextContent("Compute");
    await user.keyboard("{Enter}");
    expect(tooltip()).not.toBeInTheDocument();
  });

  it("names the badge in words", async () => {
    await setup();
    expect(
      screen.getByRole("button", { name: "Data, 2 need attention" }),
    ).toBeInTheDocument();
  });

  it("doesn't open a hover rail with a press", async () => {
    await setup({ railTrigger: "hover" });
    await user.click(compute());
    expect(nav()).not.toHaveClass(expanded);
  });
});
