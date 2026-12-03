import { fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { get } from "svelte/store";
import {
  headerInFlow,
  shellImmersive,
  shellPeek,
} from "../../src/UIShell/nav-store.js";
import { netListenerCalls } from "../utils/net-listener-calls";
import { advance, FRAME, useTransitionClock } from "../utils/transition-clock";
import { user } from "../utils/user";
import { setViewportWidth } from "../utils/viewport";
import HeaderImmersive from "./HeaderImmersive.test.svelte";

const header = () => screen.getByRole("banner");
const nav = () => screen.getByRole("navigation", { name: "Side navigation" });
const main = () => screen.getByRole("main");
const bound = () => screen.getByTestId("bound").textContent;
// What the page's shared live region holds.
const spoken = () =>
  document.querySelector("[data-announcer] [role=status]")?.textContent ?? "";

function movePointer(target: Element, x: number, y: number, type = "mouse") {
  const event = new MouseEvent("pointermove", {
    bubbles: true,
    clientX: x,
    clientY: y,
  });
  Object.defineProperty(event, "pointerType", { value: type });
  target.dispatchEvent(event);
}

function pressEscape(target: Element, init: KeyboardEventInit = {}) {
  fireEvent.keyDown(target, { key: "Escape", ...init });
}

describe("Header focus mode", () => {
  beforeEach(() => setViewportWidth(1280));
  afterEach(() => {
    setViewportWidth(1024);
    document.documentElement.removeAttribute("dir");
    document.body.classList.remove("bx--body--with-modal-open");
  });

  it.each([
    { rail: false, width: 1280 },
    { rail: true, width: 375 },
  ])(
    "moves the shell out and gives Content the window (%o)",
    async ({ rail, width }) => {
      setViewportWidth(width);
      const { unmount } = render(HeaderImmersive, {
        props: { immersive: true, rail },
      });
      await tick();

      expect(header()).toHaveClass("bx--header--immersive");
      expect(header()).not.toHaveClass("bx--header--peek");
      expect(nav()).toHaveClass("bx--side-nav--immersive");
      // Moved, never hidden: Tab still reaches it.
      expect(nav()).not.toHaveAttribute("aria-hidden", "true");
      expect(nav().style.visibility).toBe("");
      expect(main()).toHaveClass("bx--content--immersive");
      expect(main().style.marginInlineStart).toBe("0px");
      expect(get(shellImmersive)).toBe(true);
      expect(get(headerInFlow)).toBe(false);

      unmount();
      expect(get(shellImmersive)).toBe(false);
    },
  );

  it("follows the prop both ways", async () => {
    const { rerender } = render(HeaderImmersive);
    expect(get(headerInFlow)).toBe(true);
    expect(main()).not.toHaveClass("bx--content--immersive");
    expect(screen.queryByRole("button", { name: "Exit focus mode" })).toBe(
      null,
    );

    await rerender({ immersive: true });
    expect(get(headerInFlow)).toBe(false);
    expect(main()).toHaveClass("bx--content--immersive");

    await rerender({ immersive: false });
    expect(get(headerInFlow)).toBe(true);
    expect(header()).not.toHaveClass("bx--header--immersive");
  });

  it("ends on Escape, writes the bound prop and reports the trigger", async () => {
    const onChange = vi.fn();
    render(HeaderImmersive, { props: { immersive: true, onChange } });

    pressEscape(screen.getByRole("button", { name: "Export" }));
    await tick();

    expect(onChange).toHaveBeenCalledExactlyOnceWith({
      immersive: false,
      trigger: "escape-key",
    });
    expect(bound()).toBe("false");
    expect(header()).not.toHaveClass("bx--header--immersive");
  });

  it.each([
    {
      name: "another handler prevented it",
      target: () => {
        const button = screen.getByRole("button", { name: "Export" });
        button.addEventListener("keydown", (event) => event.preventDefault());
        return button;
      },
    },
    {
      name: "it cancels an IME composition",
      init: { isComposing: true },
      target: () => screen.getByRole("button", { name: "Export" }),
    },
    {
      name: "it was pressed in a text field",
      target: () => screen.getByRole("textbox", { name: "Region" }),
    },
    {
      name: "it was pressed in an editor",
      target: () => screen.getByTestId("editor"),
    },
    {
      name: "a header panel is open",
      target: () => {
        const toggle = screen.getByRole("button", { name: "Focus mode" });
        toggle.setAttribute("aria-expanded", "true");
        return toggle;
      },
    },
    {
      name: "a modal dialog is open",
      target: () => {
        document.body.classList.add("bx--body--with-modal-open");
        return screen.getByRole("button", { name: "Export" });
      },
    },
    {
      name: "immersiveCloseOn leaves it out",
      props: { immersiveCloseOn: [] as const },
      target: () => screen.getByRole("button", { name: "Export" }),
    },
  ])(
    "keeps focus mode on Escape when $name",
    async ({ props, init, target }) => {
      const onChange = vi.fn();
      render(HeaderImmersive, {
        props: { immersive: true, onChange, ...props },
      });

      pressEscape(target(), init);
      await tick();

      expect(onChange).not.toHaveBeenCalled();
      expect(bound()).toBe("true");
    },
  );

  it("keeps focus mode when immersive:change is prevented", async () => {
    const onChange = vi.fn();
    render(HeaderImmersive, {
      props: { immersive: true, cancel: true, onChange },
    });

    pressEscape(document.body);
    await tick();

    expect(onChange).toHaveBeenCalledOnce();
    expect(bound()).toBe("true");
    expect(header()).toHaveClass("bx--header--immersive");
  });

  it("ends from the exit button", async () => {
    const onChange = vi.fn();
    render(HeaderImmersive, { props: { immersive: true, onChange } });

    await user.click(screen.getByRole("button", { name: "Exit focus mode" }));

    expect(onChange).toHaveBeenCalledExactlyOnceWith({
      immersive: false,
      trigger: "handle",
    });
    expect(bound()).toBe("false");
    expect(screen.queryByRole("button", { name: "Exit focus mode" })).toBe(
      null,
    );
  });

  it("peeks while keyboard focus is in the header or side nav, and hides when it leaves", async () => {
    render(HeaderImmersive, { props: { immersive: true } });

    await user.tab();
    expect(screen.getByRole("link", { name: /skip to main/i })).toHaveFocus();
    expect(header()).toHaveClass("bx--header--peek");
    expect(nav()).toHaveClass("bx--side-nav--peek");
    expect(get(shellPeek)).toBe(true);

    // The focus mode toggle, then the exit button: jsdom has no stylesheet to
    // hide it where a pointer can hover.
    await user.tab();
    await user.tab();
    await user.tab();
    expect(screen.getByRole("link", { name: "Overview" })).toHaveFocus();
    expect(header()).toHaveClass("bx--header--peek");

    await user.tab();
    expect(screen.getByRole("button", { name: "Export" })).toHaveFocus();
    expect(header()).not.toHaveClass("bx--header--peek");
    expect(nav()).not.toHaveClass("bx--side-nav--peek");
    expect(get(shellPeek)).toBe(false);
  });

  it("registers no window listeners until focus mode turns on", async () => {
    const add = vi.spyOn(window, "addEventListener");
    const remove = vi.spyOn(window, "removeEventListener");
    const { rerender, unmount } = render(HeaderImmersive);

    expect(netListenerCalls(add, remove, "pointermove")).toBe(0);
    await rerender({ immersive: true });
    expect(netListenerCalls(add, remove, "pointermove")).toBe(1);
    unmount();
    expect(netListenerCalls(add, remove, "pointermove")).toBe(0);
    add.mockRestore();
    remove.mockRestore();
  });

  describe("pointer", () => {
    useTransitionClock();

    it("peeks after the pointer rests at the top edge, and hides after it leaves", async () => {
      render(HeaderImmersive, { props: { immersive: true } });
      const paragraph = screen.getByTestId("paragraph");

      movePointer(paragraph, 600, 2);
      await advance(FRAME + 90);
      expect(header()).not.toHaveClass("bx--header--peek");
      await advance(20);
      expect(header()).toHaveClass("bx--header--peek");

      // Over the peeked header, it stays.
      movePointer(header(), 600, 24);
      await advance(1_000);
      expect(header()).toHaveClass("bx--header--peek");

      movePointer(paragraph, 600, 300);
      await advance(FRAME + 280);
      expect(header()).toHaveClass("bx--header--peek");
      await advance(30);
      expect(header()).not.toHaveClass("bx--header--peek");
    });

    it.each([
      { dir: null, x: 2, peeks: true },
      { dir: "rtl", x: 2, peeks: false },
      { dir: "rtl", x: 1278, peeks: true },
    ])(
      "reads the inline-start edge from the direction (%o)",
      async ({ dir, x, peeks }) => {
        if (dir) document.documentElement.setAttribute("dir", dir);
        render(HeaderImmersive, { props: { immersive: true } });

        movePointer(screen.getByTestId("paragraph"), x, 300);
        await advance(500);
        expect(header().classList.contains("bx--header--peek")).toBe(peeks);
      },
    );

    it("never peeks for a touch", async () => {
      render(HeaderImmersive, { props: { immersive: true } });

      movePointer(screen.getByTestId("paragraph"), 2, 2, "touch");
      await advance(500);
      expect(header()).not.toHaveClass("bx--header--peek");
    });

    it("announces a change only when focus is outside the header", async () => {
      const { rerender } = render(HeaderImmersive);

      screen.getByRole("button", { name: "Focus mode" }).focus();
      await fireEvent.click(screen.getByRole("button", { name: "Focus mode" }));
      await advance(500);
      expect(bound()).toBe("true");
      expect(spoken()).toBe("");

      // Once the toggle's tooltip has closed: an Escape while it shows only
      // closes the tooltip.
      screen.getByRole("button", { name: "Export" }).focus();
      await advance(500);
      pressEscape(screen.getByRole("button", { name: "Export" }));
      await advance(500);
      expect(bound()).toBe("false");
      expect(spoken()).toBe("Focus mode off");

      await rerender({ immersive: true });
      await advance(500);
      expect(spoken()).toBe("Focus mode on");
    });
  });
});
