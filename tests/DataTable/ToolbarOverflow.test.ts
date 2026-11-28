import { fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { nextFrame } from "../utils/next-frame";
import { user } from "../utils/user";
import ToolbarOverflow from "./ToolbarOverflow.test.svelte";

/**
 * A `ResizeObserver` that reports the sizes a test sets, since jsdom lays
 * nothing out. The shared observer keeps one per constructor, so each test
 * gets a fresh class and a fresh observer.
 */
function stubResizeObserver() {
  const targets = new Set<Element>();
  let callback: ResizeObserverCallback = () => {};
  class FakeResizeObserver {
    constructor(cb: ResizeObserverCallback) {
      callback = cb;
    }
    observe(element: Element) {
      targets.add(element);
    }
    unobserve(element: Element) {
      targets.delete(element);
    }
    disconnect() {}
  }
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);

  let toolbar = 1000;
  let content = 300;

  /** Report the toolbar's room and the content's width, then let the frame decide. */
  async function report(sizes: { toolbar?: number; content?: number }) {
    toolbar = sizes.toolbar ?? toolbar;
    content = sizes.content ?? content;
    const entries = [...targets].map((target) => {
      const size = target.classList.contains("bx--table-toolbar")
        ? toolbar
        : content;
      return {
        target,
        contentRect: new DOMRect(0, 0, size, 48),
        borderBoxSize: [{ inlineSize: size, blockSize: 48 }],
        contentBoxSize: [{ inlineSize: size, blockSize: 48 }],
        devicePixelContentBoxSize: [],
      };
    });
    callback(entries as unknown as ResizeObserverEntry[], {} as ResizeObserver);
    await nextFrame();
    await tick();
    await tick();
  }
  return { report, targets };
}

const more = () => screen.getByRole("button", { name: "More" });
const queryMore = () => screen.queryByRole("button", { name: "More" });
const popover = () =>
  document.querySelector(".bx--toolbar-content__popover") as HTMLElement;

async function renderCollapsed(props: Record<string, unknown> = {}) {
  const observer = stubResizeObserver();
  const result = render(ToolbarOverflow, { props });
  await tick();
  await observer.report({ toolbar: 200, content: 300 });
  expect(more()).toBeInTheDocument();
  return { ...result, ...observer };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Toolbar overflow", () => {
  it("keeps the default markup without overflow", async () => {
    const { report } = stubResizeObserver();
    const { container } = render(ToolbarOverflow, {
      props: { overflow: "visible" },
    });
    await report({ toolbar: 100, content: 300 });

    const content = container.querySelector(".bx--toolbar-content");
    expect(content?.firstElementChild).toHaveClass("bx--btn");
    expect(
      container.querySelector(".bx--toolbar-content__items"),
    ).not.toBeInTheDocument();
    expect(queryMore()).not.toBeInTheDocument();
  });

  it("shows every control in the row until it is measured", () => {
    const { container } = render(ToolbarOverflow);

    expect(container.querySelector(".bx--table-toolbar")).toHaveClass(
      "bx--table-toolbar--overflow-popover",
    );
    expect(
      container.querySelector(".bx--toolbar-content__items"),
    ).toContainElement(screen.getByRole("button", { name: "Export" }));
    expect(queryMore()).not.toBeInTheDocument();
    expect(screen.getByTestId("collapsed")).toHaveTextContent("false");
  });

  it("moves the content into a closed popover when it doesn't fit", async () => {
    await renderCollapsed();

    const panel = screen.getByRole("group", { name: "More", hidden: true });
    expect(panel).toHaveClass("bx--popover-contents");
    expect(panel).toContainElement(
      screen.getByRole("button", { name: "Export", hidden: true }),
    );
    expect(more()).toHaveAttribute("aria-expanded", "false");
    expect(more()).toHaveAttribute("aria-controls", panel.id);
    expect(more()).not.toHaveAttribute("aria-pressed");
    expect(popover()).not.toHaveClass("bx--popover--open");
    expect(screen.getByTestId("collapsed")).toHaveTextContent("true");
  });

  it("names the trigger with moreText", async () => {
    const observer = stubResizeObserver();
    render(ToolbarOverflow, { props: { moreText: "More actions" } });
    await tick();
    await observer.report({ toolbar: 200, content: 300 });

    expect(
      screen.getByRole("button", { name: "More actions" }),
    ).toBeInTheDocument();
  });

  it("keeps the room other controls need beside the content", async () => {
    const { report } = stubResizeObserver();
    render(ToolbarOverflow, { props: { reserve: 128 } });
    await tick();

    await report({ toolbar: 400, content: 300 });
    expect(more()).toBeInTheDocument();

    await report({ toolbar: 500 });
    expect(queryMore()).not.toBeInTheDocument();
  });

  it("expands only once there is room to spare", async () => {
    const { report } = await renderCollapsed();

    // The content needs 300, as it measured in the row.
    await report({ toolbar: 300 });
    expect(more()).toBeInTheDocument();

    await report({ toolbar: 316 });
    expect(queryMore()).not.toBeInTheDocument();
    expect(screen.getByTestId("collapsed")).toHaveTextContent("false");
    expect(
      screen
        .getByRole("button", { name: "Export" })
        .closest(".bx--toolbar-content__items"),
    ).toBeInTheDocument();
  });

  it("keeps the row width while the content is in the popover", async () => {
    const { report } = await renderCollapsed();

    // In the popover, the content lays out in a column.
    await report({ toolbar: 320, content: 120 });
    expect(queryMore()).not.toBeInTheDocument();
  });

  it("opens on click and keeps focus on the trigger", async () => {
    await renderCollapsed();

    await user.click(more());
    expect(more()).toHaveAttribute("aria-expanded", "true");
    expect(popover()).toHaveClass("bx--popover--open");
    expect(more()).toHaveFocus();
    expect(document.querySelector(".bx--table-toolbar")).toHaveClass(
      "bx--table-toolbar--raised",
    );

    await user.tab();
    expect(screen.getByRole("button", { name: "Export" })).toHaveFocus();
  });

  it("moves focus into the popover when opened from the keyboard", async () => {
    await renderCollapsed();

    more().focus();
    await user.keyboard("{Enter}");
    await tick();
    expect(screen.getByRole("button", { name: "Export" })).toHaveFocus();
  });

  it("closes on Escape and returns focus to the trigger", async () => {
    await renderCollapsed();
    more().focus();
    await user.keyboard("{Enter}");
    await tick();

    await user.keyboard("{Escape}");
    await tick();
    expect(more()).toHaveAttribute("aria-expanded", "false");
    expect(more()).toHaveFocus();
    expect(document.querySelector(".bx--table-toolbar")).not.toHaveClass(
      "bx--table-toolbar--raised",
    );
  });

  it("closes on an outside click", async () => {
    await renderCollapsed();
    await user.click(more());

    await user.click(screen.getByRole("button", { name: "Outside" }));
    expect(more()).toHaveAttribute("aria-expanded", "false");
  });

  it("closes when focus leaves it", async () => {
    await renderCollapsed();
    await user.click(more());
    screen.getByRole("button", { name: "Create balancer" }).focus();

    await user.tab();
    expect(screen.getByRole("button", { name: "Outside" })).toHaveFocus();
    expect(more()).toHaveAttribute("aria-expanded", "false");
  });

  it("closes when batch actions take over the toolbar", async () => {
    const { rerender } = await renderCollapsed();
    await user.click(more());

    await rerender({ batchActive: true });
    await tick();
    expect(popover()).not.toHaveClass("bx--popover--open");
  });

  it("hands focus to the trigger when the focused control collapses", async () => {
    const observer = stubResizeObserver();
    render(ToolbarOverflow);
    await tick();
    await observer.report({ toolbar: 1000, content: 300 });
    screen.getByRole("button", { name: "Export" }).focus();

    await observer.report({ toolbar: 200 });
    await tick();
    expect(more()).toHaveFocus();
  });

  it("hands focus to the first control when the trigger goes", async () => {
    const { report } = await renderCollapsed();
    more().focus();

    await report({ toolbar: 1000 });
    await tick();
    expect(screen.getByRole("button", { name: "Export" })).toHaveFocus();
  });

  it("keeps focus on a control in the open popover when it expands", async () => {
    const { report } = await renderCollapsed();
    more().focus();
    await user.keyboard("{Enter}");
    await tick();
    const exportButton = screen.getByRole("button", { name: "Export" });
    expect(exportButton).toHaveFocus();

    await report({ toolbar: 1000 });
    await tick();
    expect(exportButton).toHaveFocus();
    expect(exportButton).toBe(screen.getByRole("button", { name: "Export" }));
  });

  it("goes back to the row when overflow turns off", async () => {
    const { rerender } = await renderCollapsed();

    await rerender({ overflow: "visible" });
    await tick();
    expect(queryMore()).not.toBeInTheDocument();
    expect(screen.getByTestId("collapsed")).toHaveTextContent("false");
  });

  it("stops observing on unmount", async () => {
    const { unmount, targets } = await renderCollapsed();
    expect(targets.size).toBe(2);

    unmount();
    expect(targets.size).toBe(0);
  });

  it("ignores a key press that is not Escape", async () => {
    await renderCollapsed();
    await user.click(more());

    await fireEvent.keyDown(window, { key: "Enter" });
    expect(more()).toHaveAttribute("aria-expanded", "true");
  });
});
