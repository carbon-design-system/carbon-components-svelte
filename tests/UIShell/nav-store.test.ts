import { render } from "@testing-library/svelte";
import { tick } from "svelte";
import { get } from "svelte/store";
import {
  headerHeight,
  headerOffset,
  isHeaderRendered,
  isSideNavCollapsed,
  isSideNavRail,
  isSideNavShown,
  shellFocusMode,
} from "../../src/UIShell/nav-store.js";
import { installManualResizeObserver } from "../utils/manual-resize-observer";
import NavStoreUnmount from "./nav-store.test.svelte";

describe("UI Shell shared state on unmount", () => {
  it("reports a header until the last one unmounts", async () => {
    const { component } = render(NavStoreUnmount, {
      props: { showSideNav: false },
    });
    expect(get(isHeaderRendered)).toBe(true);

    component.showFirstHeader = false;
    await tick();
    expect(get(isHeaderRendered)).toBe(true);

    component.showSecondHeader = false;
    await tick();
    expect(get(isHeaderRendered)).toBe(false);
  });

  it("clears the side nav's rail and collapsed state", async () => {
    const { component } = render(NavStoreUnmount);
    expect(get(isSideNavRail)).toBe(true);
    expect(get(isSideNavCollapsed)).toBe(true);

    component.showSideNav = false;
    await tick();
    expect(get(isSideNavRail)).toBe(false);
    expect(get(isSideNavCollapsed)).toBe(false);
  });
});

describe("headerOffset", () => {
  let isShort = false;
  let change = () => {};

  beforeEach(() => {
    vi.stubGlobal("matchMedia", () => ({
      get matches() {
        return isShort;
      },
      addEventListener: (_type: string, listener: () => void) => {
        change = listener;
      },
      removeEventListener: () => {},
    }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    isShort = false;
    isHeaderRendered.set(false);
    isSideNavShown.set(false);
  });

  it("is 0 in a short window, unless a side nav shows under the header", () => {
    const offsets: number[] = [];
    const stop = headerOffset.subscribe((offset) => offsets.push(offset));
    isHeaderRendered.set(true);
    isShort = true;
    change();
    isSideNavShown.set(true);
    isSideNavShown.set(false);
    isShort = false;
    change();
    stop();
    expect(offsets).toEqual([0, 48, 0, 48, 0, 48]);
  });

  it("is the height that a theme gives the header", async () => {
    const resize = installManualResizeObserver();
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(40);
    render(NavStoreUnmount);
    expect(get(headerOffset)).toBe(48);
    await resize.deliverAll();
    expect(get(headerOffset)).toBe(40);
    headerHeight.set(48);
  });

  it("is 0 in focus mode", () => {
    isHeaderRendered.set(true);
    shellFocusMode.set(true);
    expect(get(headerOffset)).toBe(0);

    shellFocusMode.set(false);
    expect(get(headerOffset)).toBe(48);
  });
});
