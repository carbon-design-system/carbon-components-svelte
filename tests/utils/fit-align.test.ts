import {
  clippedBy,
  fitPopoverAlign,
  keepCaretInset,
  overflowShift,
  pastWindow,
  shouldFlipAlign,
  sidePlacement,
  slideIntoWindow,
  windowShift,
} from "../../src/utils/fit-align.js";
import { popoverPlacement } from "../../src/utils/inline-align.js";
import { flushMacrotask } from "./flush-macrotask";
import { rect } from "./rect";

describe("shouldFlipAlign", () => {
  const bounds = { left: 0, right: 400 };

  it("keeps a popover that fits", () => {
    expect(shouldFlipAlign({ left: 100, right: 380 }, 120, bounds)).toBe(false);
  });

  it("flips a start-aligned popover that runs past the right edge", () => {
    // Trigger centered at 360: the mirrored popover spans 40 to 380.
    expect(shouldFlipAlign({ left: 340, right: 680 }, 360, bounds)).toBe(true);
  });

  it("flips an end-aligned popover that runs past the left edge", () => {
    expect(shouldFlipAlign({ left: -300, right: 60 }, 40, bounds)).toBe(true);
  });

  it("stays when the other side overflows as much or more", () => {
    // A popover wider than the bounds, on a trigger near the middle.
    expect(shouldFlipAlign({ left: 180, right: 620 }, 200, bounds)).toBe(false);
  });
});

function box(edges: Parameters<typeof rect>[0]) {
  const el = document.createElement("div");
  el.getBoundingClientRect = () => rect(edges);
  return el;
}

describe("sidePlacement", () => {
  it.each([
    ["bottom", "center", "bottom"],
    ["bottom", "start", "bottom-left"],
    ["bottom", "end", "bottom-right"],
    ["top", "start", "top-left"],
    ["top", "end", "top-right"],
    ["right", "center", "right"],
    ["right", "start", "right-top"],
    ["right", "end", "right-bottom"],
    ["left", "start", "left-top"],
    ["left", "end", "left-bottom"],
  ] as const)("places %s and %s as %s", (side, align, expected) => {
    expect(sidePlacement(side, align)).toBe(expected);
  });

  it("never pairs a side with an edge on its own axis", () => {
    const valid = new Set([
      "top",
      "top-left",
      "top-right",
      "bottom",
      "bottom-left",
      "bottom-right",
      "left",
      "left-top",
      "left-bottom",
      "right",
      "right-top",
      "right-bottom",
    ]);
    for (const side of ["top", "bottom", "left", "right"] as const) {
      for (const align of ["start", "center", "end"] as const) {
        expect(valid.has(sidePlacement(side, align))).toBe(true);
      }
    }
  });
});

function windowWidth(width: number) {
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(
    width,
  );
}

describe("overflowShift", () => {
  afterEach(() => vi.restoreAllMocks());

  it("leaves a box that fits where it is, even at the window's edge", () => {
    windowWidth(1000);
    expect(overflowShift(box({ left: 900, width: 100 }))).toBe(0);
    expect(overflowShift(box({ left: 0, width: 100 }))).toBe(0);
    expect(overflowShift(box({ left: 930, width: 100 }))).toBe(-38);
  });
});

describe("windowShift", () => {
  afterEach(() => vi.restoreAllMocks());

  it("slides a box past either edge back inside the margin", () => {
    windowWidth(1000);
    expect(windowShift(box({ left: -20, width: 100 }), 0)).toBe(28);
    expect(windowShift(box({ left: 950, width: 100 }), 0)).toBe(-58);
    expect(windowShift(box({ left: 300, width: 100 }), 0)).toBe(0);
  });

  it("slides a box up or down on the y axis", () => {
    vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(
      600,
    );
    expect(windowShift(box({ top: -20, height: 60 }), 0, 8, "y")).toBe(28);
    expect(windowShift(box({ top: 560, height: 60 }), 0, 8, "y")).toBe(-28);
    expect(windowShift(box({ top: 300, height: 60 }), 0, 8, "y")).toBe(0);
  });

  it("keeps the applied slide when there's no layout to measure", () => {
    windowWidth(1000);
    expect(windowShift(box({ left: -20 }), 12)).toBe(12);

    // jsdom: the window itself has no width.
    windowWidth(0);
    expect(windowShift(box({ left: 300, width: 100 }), 12)).toBe(12);
  });
});

describe("pastWindow", () => {
  afterEach(() => vi.restoreAllMocks());

  function windowSize(width: number, height: number) {
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(
      width,
    );
    vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(
      height,
    );
  }

  it("is true for a box past any edge of the window", () => {
    windowSize(1000, 600);
    const size = { width: 100, height: 40 };
    expect(pastWindow(box({ left: -20, top: 100, ...size }))).toBe(true);
    expect(pastWindow(box({ left: 950, top: 100, ...size }))).toBe(true);
    expect(pastWindow(box({ left: 300, top: -20, ...size }))).toBe(true);
    expect(pastWindow(box({ left: 300, top: 580, ...size }))).toBe(true);
    expect(pastWindow(box({ left: 300, top: 100, ...size }))).toBe(false);
  });

  it("is false with no layout to measure", () => {
    windowSize(1000, 600);
    expect(pastWindow(box({ left: -20 }))).toBe(false);

    // jsdom: the window itself has no size.
    windowSize(0, 0);
    expect(pastWindow(box({ left: -20, width: 100, height: 40 }))).toBe(false);
  });
});

describe("keepCaretInset", () => {
  // A body from 0 to 100 on the slide axis.
  it("stops a slide 1rem short of the caret", () => {
    // Sliding down 40 would leave the caret at 10, 6px from the top edge.
    expect(keepCaretInset(40, 0, 100, 50, 16)).toBe(34);
    // Sliding up 45 would leave the caret 5px from the bottom edge.
    expect(keepCaretInset(-45, 0, 100, 50, 16)).toBe(-34);
  });

  it("leaves a slide that keeps the caret clear alone", () => {
    expect(keepCaretInset(20, 0, 100, 50, 16)).toBe(20);
    expect(keepCaretInset(-20, 0, 100, 50, 16)).toBe(-20);
  });

  it("never slides toward a caret already closer than the inset", () => {
    // A start-aligned caret 8px from the edge: a slide toward it is
    // dropped, and one away from it still applies.
    expect(keepCaretInset(5, 0, 100, 8, 16)).toBe(0);
    expect(keepCaretInset(-30, 0, 100, 8, 16)).toBe(-30);
  });
});

describe("slideIntoWindow", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  // A tooltip body 100px wide at `left` before any slide, in a portal on
  // `side` of its anchor, in a 1000px window.
  function tooltipBody(left: number, side: string) {
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(
      1000,
    );
    const portal = document.createElement("div");
    portal.setAttribute("data-floating-portal", "");
    portal.setAttribute("data-floating-direction", side);
    const body = document.createElement("span");
    body.getBoundingClientRect = () =>
      rect({
        left: left + (Number.parseFloat(body.style.left) || 0),
        width: 100,
      });
    portal.append(body);
    document.body.append(portal);
    const action = slideIntoWindow(body);
    return { portal, body, action };
  }

  it("slides a body above or below the anchor back inside the window", async () => {
    const { portal, body, action } = tooltipBody(950, "bottom");
    await flushMacrotask();
    expect(body.style.left).toBe("-58px");
    expect(body.style.position).toBe("relative");

    // The portal moves again: the slide is measured from the new spot.
    portal.style.top = "10px";
    await flushMacrotask();
    expect(body.style.left).toBe("-58px");
    action.destroy();
  });

  it("leaves a body beside the anchor in place", async () => {
    const { body, action } = tooltipBody(950, "right");
    await flushMacrotask();
    expect(body.style.left).toBe("");
    action.destroy();
  });
});

describe("clippedBy", () => {
  afterEach(() => document.body.replaceChildren());

  // A box at `edges` whose padding box is the same size: no borders or
  // scrollbars. jsdom doesn't expand the `overflow` shorthand, so styles
  // set each axis.
  function place(
    el: HTMLElement,
    edges: Parameters<typeof rect>[0],
    style: Partial<CSSStyleDeclaration> = {},
  ) {
    const r = rect(edges);
    el.getBoundingClientRect = () => r;
    Object.defineProperty(el, "clientWidth", {
      value: r.width,
      configurable: true,
    });
    Object.defineProperty(el, "clientHeight", {
      value: r.height,
      configurable: true,
    });
    Object.assign(el.style, style);
    return el;
  }

  function tree() {
    const outer = document.createElement("div");
    const inner = document.createElement("div");
    const menu = document.createElement("div");
    inner.append(menu);
    outer.append(inner);
    document.body.append(outer);
    return { outer, inner, menu };
  }

  it("finds the box a menu runs past", () => {
    const { outer, inner, menu } = tree();
    place(
      outer,
      { top: 0, left: 0, width: 400, height: 120 },
      { overflowX: "hidden", overflowY: "hidden" },
    );
    place(inner, { top: 0, left: 0, width: 400, height: 40 });
    place(menu, { top: 40, left: 0, width: 200, height: 160 });
    expect(clippedBy(menu)).toBe(outer);
  });

  it("counts every contain value that clips paint", () => {
    const { outer, menu } = tree();
    place(outer, { top: 0, left: 0, width: 400, height: 120 });
    place(menu, { top: 40, left: 0, width: 200, height: 160 });
    // jsdom drops `contain`, so stub the one computed value under test.
    const real = window.getComputedStyle;
    const spy = vi.spyOn(window, "getComputedStyle");
    for (const contain of ["paint", "content", "strict", "layout"]) {
      spy.mockImplementation((el) => {
        const style = real(el);
        return el === outer
          ? ({
              ...style,
              overflowX: "visible",
              overflowY: "visible",
              contain,
            } as CSSStyleDeclaration)
          : style;
      });
      expect(clippedBy(menu), contain).toBe(
        contain === "layout" ? null : outer,
      );
    }
    spy.mockRestore();
  });

  it("returns null for a menu that fits, or one with no layout", () => {
    const { outer, menu } = tree();
    place(
      outer,
      { top: 0, left: 0, width: 400, height: 400 },
      { overflowX: "auto", overflowY: "auto" },
    );
    place(menu, { top: 40, left: 0, width: 200, height: 160 });
    expect(clippedBy(menu)).toBe(null);

    place(menu, { top: 300, left: 0, width: 0, height: 0 });
    expect(clippedBy(menu)).toBe(null);
  });

  it("only counts the axis a box clips", () => {
    const { outer, menu } = tree();
    place(
      outer,
      { top: 0, left: 0, width: 400, height: 120 },
      {
        overflowX: "hidden",
        overflowY: "visible",
      },
    );
    place(menu, { top: 40, left: 0, width: 200, height: 160 });
    expect(clippedBy(menu)).toBe(null);
  });

  it("skips boxes a fixed or absolute menu escapes", () => {
    const { outer, inner, menu } = tree();
    place(outer, { top: 0, left: 0, width: 400, height: 400 });
    place(
      inner,
      { top: 0, left: 0, width: 400, height: 40 },
      { overflowX: "hidden", overflowY: "hidden" },
    );
    place(
      menu,
      { top: 40, left: 0, width: 200, height: 160 },
      {
        position: "fixed",
      },
    );
    expect(clippedBy(menu)).toBe(null);

    // Positioned against `outer`, so `inner`'s overflow doesn't reach it.
    menu.style.position = "absolute";
    Object.defineProperty(menu, "offsetParent", { value: outer });
    expect(clippedBy(menu)).toBe(null);

    Object.assign(outer.style, { overflowX: "hidden", overflowY: "hidden" });
    place(menu, { top: 300, left: 0, width: 200, height: 160 });
    expect(clippedBy(menu)).toBe(outer);
  });
});

describe("fitPopoverAlign", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  // A 1000 x 600 window with a 40 x 20 anchor at `anchorAt`, and an open
  // popover at `popover`.
  function setup(
    anchorAt: { left: number; top: number },
    popover: Parameters<typeof rect>[0],
  ) {
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(
      1000,
    );
    vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(
      600,
    );
    const anchor = document.createElement("div");
    const el = document.createElement("div");
    anchor.append(el);
    document.body.append(anchor);
    anchor.getBoundingClientRect = () =>
      rect({ ...anchorAt, width: 40, height: 20 });
    el.getBoundingClientRect = () => rect(popover);
    return { anchor, el };
  }

  it("keeps a placement that fits", () => {
    const { el, anchor } = setup(
      { left: 100, top: 100 },
      { left: 100, top: 120, width: 300, height: 100 },
    );
    expect(fitPopoverAlign(el, anchor, "bottom-left")).toBe("bottom-left");
  });

  it("takes the other edge at the window's right edge", () => {
    // Start-aligned at 900, it runs to 1200; end-aligned, 640 to 940.
    const { el, anchor } = setup(
      { left: 900, top: 100 },
      { left: 900, top: 120, width: 300, height: 100 },
    );
    expect(fitPopoverAlign(el, anchor, "bottom-left")).toBe("bottom-right");
  });

  it("moves a centered popover to the edge with room", () => {
    const { el, anchor } = setup(
      { left: 10, top: 100 },
      { left: -120, top: 120, width: 300, height: 100 },
    );
    expect(fitPopoverAlign(el, anchor, "bottom")).toBe("bottom-left");
  });

  it("opens above at the bottom of the window", () => {
    const { el, anchor } = setup(
      { left: 100, top: 560 },
      { left: 100, top: 580, width: 300, height: 100 },
    );
    expect(fitPopoverAlign(el, anchor, "bottom-left")).toBe("top-left");
  });

  it("takes the other side beside the anchor, and the other edge", () => {
    // Right of an anchor near the window's right and bottom edges.
    const { el, anchor } = setup(
      { left: 900, top: 560 },
      { left: 940, top: 560, width: 200, height: 100 },
    );
    expect(fitPopoverAlign(el, anchor, "right-top")).toBe("left-bottom");
  });

  // A 600px popover 8px right of a centered anchor needs 608px; each side
  // has 480px.
  it.each([
    ["below", 100, "bottom"],
    ["above, at the bottom of the window", 560, "top"],
  ] as const)("opens %s when neither side has room", (_, top, expected) => {
    const { el, anchor } = setup(
      { left: 480, top },
      { left: 528, top, width: 600, height: 20 },
    );
    expect(fitPopoverAlign(el, anchor, "right")).toBe(expected);
  });

  it("aligns the move below to the edge with room", () => {
    // Centered under the anchor at 120, a 900px popover would start at -330.
    const { el, anchor } = setup(
      { left: 100, top: 100 },
      { left: 92 - 900, top: 100, width: 900, height: 20 },
    );
    expect(fitPopoverAlign(el, anchor, "left-top")).toBe("bottom-left");
  });

  it("fits within the box that clips it across the page", () => {
    // The box ends at 500; the window has room.
    const { el, anchor } = setup(
      { left: 400, top: 100 },
      { left: 400, top: 120, width: 300, height: 100 },
    );
    const box = document.createElement("div");
    box.style.overflowX = "auto";
    box.append(anchor);
    document.body.append(box);
    box.getBoundingClientRect = () => rect({ width: 500, height: 400 });
    Object.defineProperty(box, "clientWidth", { value: 500 });
    expect(fitPopoverAlign(el, anchor, "bottom-left")).toBe("bottom-right");
  });

  it("keeps the placement with no layout, or an anchor out of view", () => {
    const hidden = setup({ left: 900, top: 100 }, { left: 900, top: 120 });
    expect(fitPopoverAlign(hidden.el, hidden.anchor, "bottom-left")).toBe(
      "bottom-left",
    );
    const away = setup(
      { left: 900, top: 700 },
      { left: 900, top: 720, width: 300, height: 100 },
    );
    expect(fitPopoverAlign(away.el, away.anchor, "bottom-left")).toBe(
      "bottom-left",
    );
  });

  // Popover passes the physical placement of its `align`, so in RTL a
  // `bottom-start` popover fits from `bottom-right`.
  it.each([
    [false, 900, "bottom-right"],
    [true, 900, "bottom-right"],
    [false, 10, "bottom-left"],
    [true, 10, "bottom-left"],
  ] as const)(
    "fits bottom-start in %s RTL at %spx to %s",
    (rtl, left, expected) => {
      const placement = popoverPlacement("bottom-start", rtl);
      // Start-aligned (left edge on the anchor's left) or end-aligned.
      const start = placement === "bottom-left" ? left : left + 40 - 300;
      const { el, anchor } = setup(
        { left, top: 100 },
        { left: start, top: 120, width: 300, height: 100 },
      );
      expect(fitPopoverAlign(el, anchor, placement)).toBe(expected);
    },
  );
});
