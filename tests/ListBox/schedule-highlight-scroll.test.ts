import { scheduleHighlightScroll } from "../../src/ListBox/menu-window.js";

/** A stand-in for `createMenuWindow`'s return value. */
function buildMenuWindow() {
  return {
    update: vi.fn(),
    scrollIntoView: vi.fn(),
    sync: vi.fn(),
    noteScroll: vi.fn(),
    reset: vi.fn(),
    destroy: vi.fn(),
  };
}

const baseOptions = {
  open: true,
  shouldVirtualize: true,
  highlightedIndex: 2,
  prevHighlightedIndex: 1,
  listRef: document.createElement("ul"),
};

describe("scheduleHighlightScroll", () => {
  it("scrolls the highlighted option into view once ticked", async () => {
    const menuWindow = buildMenuWindow();
    const next = scheduleHighlightScroll({ ...baseOptions, menuWindow });

    await Promise.resolve();
    await Promise.resolve();

    expect(next).toBe(2);
    expect(menuWindow.scrollIntoView).toHaveBeenCalledWith(2, "nearest");
  });

  it.each([
    ["the menu is closed", { open: false }],
    ["not virtualized", { shouldVirtualize: false }],
    ["the index did not change", { highlightedIndex: 1 }],
    ["highlightedIndex is negative", { highlightedIndex: -1 }],
    ["there is no list ref", { listRef: null }],
  ])("does nothing when %s", async (_, options) => {
    const menuWindow = buildMenuWindow();
    const next = scheduleHighlightScroll({
      ...baseOptions,
      ...options,
      menuWindow,
    });

    await Promise.resolve();
    await Promise.resolve();

    expect(next).toBe(1);
    expect(menuWindow.scrollIntoView).not.toHaveBeenCalled();
  });
});
