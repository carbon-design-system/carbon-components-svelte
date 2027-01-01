import { fireEvent, render, screen } from "@testing-library/svelte";
import DataGridWithText from "carbon-components-svelte/DataGrid/DataGrid.svelte";
import { tick } from "svelte";
import { rect } from "../utils/rect";
import { user } from "../utils/user";
import DataGrid from "./DataGrid.test.svelte";

/** Reports a 600 by 320 grid, as a browser would, in place of the shared 0 by 100 mock. */
class ViewportObserver {
  callback: ResizeObserverCallback;
  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
  }
  observe(element: Element) {
    queueMicrotask(() =>
      this.callback(
        [
          { target: element, contentRect: rect({ width: 600, height: 320 }) },
        ] as ResizeObserverEntry[],
        this as unknown as ResizeObserver,
      ),
    );
  }
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", ViewportObserver);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function makeGrid(rowCount: number, columnCount: number) {
  const columns = Array.from({ length: columnCount }, (_, c) => ({
    key: `c${c}`,
    title: `Column ${c}`,
    width: 100,
  }));
  const rows = Array.from({ length: rowCount }, (_, r) =>
    Object.fromEntries(columns.map((column, c) => [column.key, `r${r}c${c}`])),
  );
  return { columns, rows };
}

const cell = (row: number, column: number) =>
  document.querySelector<HTMLElement>(
    `[role="gridcell"][data-row="${row}"][data-column="${column}"]`,
  );

function mustCell(row: number, column: number) {
  const found = cell(row, column);
  assert(found, `cell ${row},${column} is painted`);
  return found;
}

const active = () => screen.getByTestId("active").textContent;
const selection = () => screen.getByTestId("selection").textContent;
const announced = () =>
  document.querySelector<HTMLElement>('[role="status"][aria-live]');

/**
 * Give the grid the box a browser would: 600 by 320, with 15px scrollbars
 * at the inline end and the bottom, inside it.
 */
function measure(grid: HTMLElement) {
  vi.spyOn(grid, "getBoundingClientRect").mockReturnValue(
    rect({ width: 600, height: 320 }),
  );
  Object.defineProperty(grid, "clientWidth", { value: 585 });
  Object.defineProperty(grid, "clientHeight", { value: 305 });
}

/** Let the grid take its size, and render what follows from it. */
async function settle() {
  await tick();
  await tick();
}

/** Scroll the grid the way the browser does: set the offset, then fire `scroll`. */
async function scrollTo(grid: HTMLElement, top: number, left = 0) {
  Object.defineProperty(grid, "scrollTop", { value: top, configurable: true });
  Object.defineProperty(grid, "scrollLeft", {
    value: left,
    configurable: true,
  });
  await fireEvent.scroll(grid);
}

describe("DataGrid", () => {
  describe("semantics", () => {
    it("takes a v11 size alias", () => {
      render(DataGrid, { ...makeGrid(3, 3), size: "xs" });

      const grid = screen.getByRole("grid");
      expect(grid.style.getPropertyValue("--ccs-data-grid-row-height")).toBe(
        "24px",
      );
    });

    it("moves focus back to a cell before a page's own keydown runs", async () => {
      const focused: (Element | null)[] = [];
      render(DataGrid, {
        ...makeGrid(3, 3),
        withButton: true,
        onKeydown: () => focused.push(document.activeElement),
      });
      const button = screen.getByRole("button", { name: "r0c1" });
      button.focus();

      await user.keyboard("{Escape}");

      expect(focused).toEqual([button.closest('[role="gridcell"]')]);
    });

    it("announces a selection with selectionDescription", async () => {
      render(DataGrid, {
        ...makeGrid(5, 5),
        selectionDescription: (rows: number, columns: number) =>
          `${rows} x ${columns}`,
      });
      mustCell(0, 0).focus();

      await user.keyboard("{Shift>}{ArrowDown}{ArrowRight}{/Shift}");

      expect(document.querySelector('[aria-live="polite"]')).toHaveTextContent(
        "2 x 2",
      );
    });

    it("dispatches a change event for each bindable value", async () => {
      const onChange = vi.fn();
      render(DataGrid, { ...makeGrid(5, 5), onChange });
      expect(onChange).not.toHaveBeenCalled();
      mustCell(0, 0).focus();

      await user.keyboard("{ArrowDown}");
      expect(onChange).toHaveBeenLastCalledWith("active-cell:change", {
        activeCell: { row: 1, column: 0 },
      });

      await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
      expect(onChange).toHaveBeenLastCalledWith("selection:change", {
        selection: { startRow: 1, startColumn: 0, endRow: 1, endColumn: 1 },
      });
      expect(onChange).toHaveBeenCalledTimes(2);
    });

    it("counts every row and column, though it paints few", () => {
      render(DataGrid, makeGrid(1000, 30));

      const grid = screen.getByRole("grid", { name: "Sales" });
      expect(grid).toHaveAttribute("aria-rowcount", "1001");
      // 30 columns and the row headers.
      expect(grid).toHaveAttribute("aria-colcount", "31");
      expect(grid).toHaveAttribute("aria-multiselectable", "true");
      expect(grid).toHaveAttribute("aria-readonly", "true");
      expect(screen.getAllByRole("row").length).toBeLessThan(30);
      expect(cell(500, 0)).toBeNull();
      expect(cell(0, 29)).toBeNull();
    });

    it("indexes rows and columns by their place in the whole grid", () => {
      render(DataGrid, makeGrid(1000, 30));

      const [header, first] = screen.getAllByRole("row");
      expect(header).toHaveAttribute("aria-rowindex", "1");
      expect(first).toHaveAttribute("aria-rowindex", "2");
      expect(
        within(header, "columnheader").map((node) =>
          node.getAttribute("aria-colindex"),
        )[0],
      ).toBe("1");
      // Column 0 is the second column, after the row header.
      expect(mustCell(0, 0)).toHaveAttribute("aria-colindex", "2");
      expect(mustCell(3, 4)).toHaveAttribute("aria-colindex", "6");
      expect(screen.getAllByRole("rowheader")[0]).toHaveTextContent("1");
    });

    it("numbers the columns from 1 without row headers", () => {
      render(DataGrid, { ...makeGrid(10, 5), rowHeaders: false });

      expect(screen.getByRole("grid")).toHaveAttribute("aria-colcount", "5");
      expect(mustCell(0, 0)).toHaveAttribute("aria-colindex", "1");
      expect(screen.queryAllByRole("rowheader")).toHaveLength(0);
    });

    it("has one tab stop, the active cell", () => {
      render(DataGrid, makeGrid(1000, 30));

      const stops = document.querySelectorAll(
        '[role="gridcell"][tabindex="0"]',
      );
      expect(stops).toHaveLength(1);
      expect(stops[0]).toBe(mustCell(0, 0));
    });

    it("keeps the active cell painted after it scrolls out of the window", async () => {
      render(DataGrid, makeGrid(1000, 30));
      const grid = screen.getByRole("grid");

      await scrollTo(grid, 32 * 600);

      expect(cell(300, 0)).toBeNull();
      expect(mustCell(0, 0)).toHaveAttribute("tabindex", "0");
      expect(cell(600, 0)).not.toBeNull();
    });
  });

  describe("virtual columns", () => {
    it("paints the columns in view as the grid scrolls sideways", async () => {
      render(DataGrid, makeGrid(10, 30));
      const grid = screen.getByRole("grid");

      await scrollTo(grid, 0, 2000);

      expect(cell(2, 0)).not.toBeNull();
      expect(cell(2, 3)).toBeNull();
      expect(mustCell(2, 20)).toHaveAttribute("aria-colindex", "22");
      expect(cell(2, 29)).toBeNull();
    });

    it("reads a negative scroll offset as the distance from the inline start", async () => {
      render(DataGrid, { ...makeGrid(10, 30), dir: "rtl" });
      const grid = screen.getByRole("grid");

      await scrollTo(grid, 0, -2000);

      expect(cell(2, 3)).toBeNull();
      expect(cell(2, 20)).not.toBeNull();
    });
  });

  describe("keyboard", () => {
    it("moves one cell with the arrow keys and stops at the edges", async () => {
      render(DataGrid, makeGrid(20, 5));
      mustCell(0, 0).focus();

      await user.keyboard("{ArrowDown}{ArrowRight}{ArrowRight}");
      expect(active()).toBe("1,2");
      expect(mustCell(1, 2)).toHaveFocus();
      expect(mustCell(1, 2)).toHaveAttribute("tabindex", "0");
      expect(mustCell(0, 0)).toHaveAttribute("tabindex", "-1");

      await user.keyboard(
        "{ArrowUp}{ArrowUp}{ArrowLeft}{ArrowLeft}{ArrowLeft}",
      );
      expect(active()).toBe("0,0");
    });

    it("goes to the row ends with Home and End, and the grid ends with Ctrl", async () => {
      render(DataGrid, makeGrid(20, 5));
      mustCell(0, 0).focus();

      await user.keyboard("{ArrowDown}{ArrowDown}{End}");
      expect(active()).toBe("2,4");

      await user.keyboard("{Home}");
      expect(active()).toBe("2,0");

      await user.keyboard("{Control>}{End}{/Control}");
      expect(active()).toBe("19,4");

      await user.keyboard("{Control>}{Home}{/Control}");
      expect(active()).toBe("0,0");
    });

    it("pages by the rows in view", async () => {
      // 320px less the header row leaves nine 32px rows.
      render(DataGrid, makeGrid(100, 5));
      mustCell(0, 0).focus();

      await user.keyboard("{PageDown}");
      expect(active()).toBe("9,0");

      await user.keyboard("{PageUp}");
      expect(active()).toBe("0,0");
    });

    it("swaps the horizontal arrows under dir=rtl", async () => {
      render(DataGrid, { ...makeGrid(5, 5), dir: "rtl" });
      mustCell(0, 2).focus();
      await user.keyboard("{ArrowRight}");
      expect(active()).toBe("0,1");

      await user.keyboard("{ArrowLeft}{ArrowLeft}");
      expect(active()).toBe("0,3");
    });

    it("scrolls a distant cell into view and focuses it", async () => {
      render(DataGrid, makeGrid(100, 10));

      await user.click(screen.getByRole("button", { name: "Go to cell" }));
      await tick();

      expect(active()).toBe("40,3");
      expect(mustCell(40, 3)).toHaveFocus();
    });

    it("leaves a control inside a cell its own keys", async () => {
      render(DataGrid, { ...makeGrid(5, 5), withButton: true });
      const button = screen.getByRole("button", { name: "r0c1" });
      button.focus();

      await user.keyboard("{ArrowRight}{ArrowDown}");

      expect(active()).toBe("0,1");
      expect(button).toHaveFocus();
    });

    it("clamps the active cell when the rows shrink", async () => {
      const { rerender } = render(DataGrid, makeGrid(20, 5));
      mustCell(0, 0).focus();
      await user.keyboard("{Control>}{End}{/Control}");

      await rerender(makeGrid(3, 2));
      await tick();

      expect(active()).toBe("2,1");
      expect(mustCell(2, 1)).toHaveAttribute("tabindex", "0");
    });

    it("keeps its place and the focus while there are no rows", async () => {
      const { rows, columns } = makeGrid(20, 5);
      const { rerender } = render(DataGrid, { rows, columns });
      mustCell(0, 0).focus();
      await user.keyboard("{ArrowDown}{ArrowDown}{ArrowRight}");

      await rerender({ rows: [] });
      await settle();
      await rerender({ rows });
      await settle();

      expect(active()).toBe("2,1");
      expect(mustCell(2, 1)).toHaveFocus();
    });

    it("keeps the focus when its row or every row goes", async () => {
      const { rerender } = render(DataGrid, makeGrid(20, 5));
      mustCell(0, 0).focus();
      await user.keyboard("{Control>}{End}{/Control}");

      await rerender(makeGrid(3, 2));
      await settle();
      expect(mustCell(2, 1)).toHaveFocus();

      await rerender({ ...makeGrid(0, 2) });
      await settle();
      expect(screen.getByRole("gridcell")).toHaveFocus();
    });
  });

  describe("selection", () => {
    it("extends a rectangle with Shift and the arrow keys", async () => {
      render(DataGrid, makeGrid(20, 5));
      mustCell(1, 1).focus();

      await user.keyboard("{Shift>}{ArrowDown}{ArrowRight}{/Shift}");

      expect(selection()).toBe("1,1:2,2");
      // The active cell stays where the selection began.
      expect(active()).toBe("1,1");
      const selected = [
        ...document.querySelectorAll('[role="gridcell"][aria-selected="true"]'),
      ];
      expect(selected).toEqual([
        mustCell(1, 1),
        mustCell(1, 2),
        mustCell(2, 1),
        mustCell(2, 2),
      ]);
      expect(mustCell(0, 0)).toHaveAttribute("aria-selected", "false");
    });

    it("marks the edges of the rectangle", async () => {
      render(DataGrid, makeGrid(20, 5));
      mustCell(1, 1).focus();

      await user.keyboard("{Shift>}{ArrowDown}{ArrowRight}{/Shift}");

      expect(mustCell(1, 1)).toHaveClass(
        "bx--data-grid__cell--range-top",
        "bx--data-grid__cell--range-start",
      );
      expect(mustCell(2, 2)).toHaveClass(
        "bx--data-grid__cell--range-bottom",
        "bx--data-grid__cell--range-end",
      );
      expect(mustCell(2, 1)).toHaveClass("bx--data-grid__cell--range-bottom");
      expect(mustCell(2, 1)).not.toHaveClass(
        "bx--data-grid__cell--range-top",
        "bx--data-grid__cell--range-end",
      );
    });

    it("shrinks it back, and a single cell is not a selection", async () => {
      render(DataGrid, makeGrid(20, 5));
      mustCell(1, 1).focus();

      await user.keyboard("{Shift>}{ArrowDown}{/Shift}");
      expect(selection()).toBe("1,1:2,1");

      await user.keyboard("{Shift>}{ArrowUp}{/Shift}");
      expect(selection()).toBe("none");
      expect(
        document.querySelector('[role="gridcell"][aria-selected="true"]'),
      ).toBeNull();
    });

    it("clears the selection with Escape and with a plain arrow key", async () => {
      render(DataGrid, makeGrid(20, 5));
      mustCell(1, 1).focus();

      await user.keyboard("{Shift>}{ArrowDown}{/Shift}{Escape}");
      expect(selection()).toBe("none");

      await user.keyboard("{Shift>}{ArrowDown}{/Shift}{ArrowRight}");
      expect(selection()).toBe("none");
      expect(active()).toBe("1,2");
    });

    it("selects the grid, a column and a row from the keyboard", async () => {
      render(DataGrid, makeGrid(20, 5));
      mustCell(3, 2).focus();

      await user.keyboard("{Control>}a{/Control}");
      expect(selection()).toBe("0,0:19,4");

      await user.keyboard("{Control>} {/Control}");
      expect(selection()).toBe("0,2:19,2");

      await user.keyboard("{Shift>} {/Shift}");
      expect(selection()).toBe("3,0:3,4");
      expect(active()).toBe("3,2");
    });

    it("selects by dragging from one cell to another", async () => {
      render(DataGrid, makeGrid(20, 5));
      const grid = screen.getByRole("grid");
      measure(grid);
      // Row headers are 48px wide, columns 100px, rows 32px, header row 32px.
      const at = (row: number, column: number) => ({
        clientX: 48 + column * 100 + 10,
        clientY: 32 + row * 32 + 10,
        pointerId: 1,
      });

      await fireEvent.pointerDown(mustCell(1, 1), at(1, 1));
      await fireEvent.pointerMove(grid, at(3, 2));
      await fireEvent.pointerUp(grid, at(3, 2));

      expect(selection()).toBe("1,1:3,2");
      expect(active()).toBe("1,1");
      expect(mustCell(1, 1)).toHaveFocus();
    });

    it("leaves the selection alone when a scrollbar is pressed", async () => {
      render(DataGrid, makeGrid(20, 5));
      const grid = screen.getByRole("grid");
      measure(grid);
      mustCell(1, 1).focus();

      // The vertical scrollbar, then the horizontal one.
      await fireEvent.pointerDown(grid, {
        clientX: 592,
        clientY: 100,
        pointerId: 1,
      });
      await fireEvent.pointerUp(grid, { pointerId: 1 });
      await fireEvent.pointerDown(grid, {
        clientX: 200,
        clientY: 312,
        pointerId: 1,
      });
      await fireEvent.pointerUp(grid, { pointerId: 1 });

      expect(selection()).toBe("none");
      expect(active()).toBe("1,1");
    });

    it("selects a column, a row, or the grid from its header", async () => {
      render(DataGrid, makeGrid(20, 5));
      const grid = screen.getByRole("grid");
      measure(grid);

      // Over the "Column 2" header.
      await fireEvent.pointerDown(grid, {
        clientX: 48 + 250,
        clientY: 10,
        pointerId: 1,
      });
      await fireEvent.pointerUp(grid, { pointerId: 1 });
      expect(selection()).toBe("0,2:19,2");

      // Over the row header of the fifth row.
      await fireEvent.pointerDown(grid, {
        clientX: 10,
        clientY: 32 * 5 + 10,
        pointerId: 1,
      });
      await fireEvent.pointerUp(grid, { pointerId: 1 });
      expect(selection()).toBe("4,0:4,4");

      // Over the corner.
      await fireEvent.pointerDown(grid, {
        clientX: 10,
        clientY: 10,
        pointerId: 1,
      });
      await fireEvent.pointerUp(grid, { pointerId: 1 });
      expect(selection()).toBe("0,0:19,4");
    });

    it("moves on a tap, and not when a finger starts to scroll", async () => {
      const range = { startRow: 0, startColumn: 0, endRow: 2, endColumn: 1 };
      render(DataGrid, { ...makeGrid(20, 5), selection: range });
      const grid = screen.getByRole("grid");
      measure(grid);
      const at = {
        clientX: 48 + 210,
        clientY: 32 + 3 * 32 + 10,
        pointerId: 1,
        pointerType: "touch",
      };

      await fireEvent.pointerDown(mustCell(3, 2), at);
      await fireEvent.pointerCancel(grid, at);
      expect(selection()).toBe("0,0:2,1");
      expect(active()).toBe("0,0");

      await fireEvent.pointerDown(mustCell(3, 2), at);
      await fireEvent.pointerUp(grid, at);
      await fireEvent.click(mustCell(3, 2), at);
      expect(selection()).toBe("none");
      expect(active()).toBe("3,2");
    });
  });

  describe("clipboard", () => {
    function clipboard(text = "") {
      const store: Record<string, string> = {};
      return {
        store,
        data: {
          setData: (type: string, value: string) => {
            store[type] = value;
          },
          getData: () => text,
        },
      };
    }

    it("copies the selection as TSV and as an HTML table", async () => {
      render(DataGrid, makeGrid(20, 5));
      mustCell(1, 1).focus();
      await user.keyboard("{Shift>}{ArrowDown}{ArrowRight}{/Shift}");
      const { store, data } = clipboard();

      await fireEvent.copy(mustCell(1, 1), { clipboardData: data });

      expect(store["text/plain"]).toBe("r1c1\tr1c2\nr2c1\tr2c2");
      expect(store["text/html"]).toBe(
        "<table><tbody><tr><td>r1c1</td><td>r1c2</td></tr><tr><td>r2c1</td><td>r2c2</td></tr></tbody></table>",
      );
    });

    it("copies the active cell when nothing else is selected", async () => {
      render(DataGrid, makeGrid(20, 5));
      mustCell(2, 3).focus();
      await tick();
      const { store, data } = clipboard();

      await fireEvent.copy(mustCell(2, 3), { clipboardData: data });

      expect(store["text/plain"]).toBe("r2c3");
    });

    it("announces a second copy with the same text", async () => {
      render(DataGrid, makeGrid(20, 5));
      mustCell(2, 3).focus();
      await fireEvent.copy(mustCell(2, 3), { clipboardData: clipboard().data });
      await settle();
      const status = announced();
      assert(status);
      const text = status.textContent;
      const onChange = vi.fn();
      const observer = new MutationObserver(onChange);
      observer.observe(status, { characterData: true, subtree: true });

      await fireEvent.copy(mustCell(2, 3), { clipboardData: clipboard().data });
      await settle();

      expect(onChange).toHaveBeenCalled();
      observer.disconnect();
      expect(status.textContent).toBe(text);
    });

    it("lets a copy listener cancel the copy", async () => {
      const onCopy = vi.fn((event: CustomEvent) => event.preventDefault());
      render(DataGrid, { ...makeGrid(20, 5), onCopy });
      mustCell(2, 3).focus();
      await tick();
      const { store, data } = clipboard();

      await fireEvent.copy(mustCell(2, 3), { clipboardData: data });

      expect(onCopy.mock.calls[0][0].detail).toEqual({
        range: { startRow: 2, startColumn: 3, endRow: 2, endColumn: 3 },
        matrix: [["r2c3"]],
        missing: false,
      });
      expect(store).toEqual({});
    });

    it("hands a pasted matrix to the consumer and selects what it covers", async () => {
      const onPaste = vi.fn();
      render(DataGrid, { ...makeGrid(20, 5), onPaste });
      mustCell(2, 1).focus();
      const { data } = clipboard('a\tb\n"c\td"\te');

      await fireEvent.paste(mustCell(2, 1), { clipboardData: data });

      expect(onPaste).toHaveBeenCalledTimes(1);
      expect(onPaste.mock.calls[0][0].detail).toEqual({
        matrix: [
          ["a", "b"],
          ["c\td", "e"],
        ],
        text: 'a\tb\n"c\td"\te',
        range: { startRow: 2, startColumn: 1, endRow: 3, endColumn: 2 },
        truncated: false,
      });
      expect(selection()).toBe("2,1:3,2");
    });

    it("pastes at the top left of the selection and reports a clamped paste", async () => {
      const onPaste = vi.fn();
      render(DataGrid, { ...makeGrid(4, 3), onPaste });
      mustCell(2, 1).focus();
      await user.keyboard("{Shift>}{ArrowDown}{/Shift}");
      const { data } = clipboard("a\tb\tc\nd\te\tf\ng\th\ti");

      await fireEvent.paste(mustCell(2, 1), { clipboardData: data });

      expect(onPaste.mock.calls[0][0].detail.range).toEqual({
        startRow: 2,
        startColumn: 1,
        endRow: 3,
        endColumn: 2,
      });
      expect(onPaste.mock.calls[0][0].detail.truncated).toBe(true);
    });

    it("moves the focus to the first pasted cell", async () => {
      render(DataGrid, makeGrid(20, 5));
      mustCell(4, 1).focus();
      await user.keyboard("{Shift>}{ArrowUp}{ArrowUp}{/Shift}");
      const { data } = clipboard("a");

      await fireEvent.paste(mustCell(4, 1), { clipboardData: data });
      await settle();

      expect(active()).toBe("2,1");
      expect(mustCell(2, 1)).toHaveFocus();
    });

    it("leaves the selection alone when the consumer cancels a paste", async () => {
      const onPaste = vi.fn((event: CustomEvent) => event.preventDefault());
      render(DataGrid, { ...makeGrid(20, 5), onPaste });
      mustCell(2, 1).focus();
      const { data } = clipboard("a\tb");

      await fireEvent.paste(mustCell(2, 1), { clipboardData: data });

      expect(onPaste).toHaveBeenCalledTimes(1);
      expect(selection()).toBe("none");
    });

    it("ignores a paste of nothing", async () => {
      const onPaste = vi.fn();
      render(DataGrid, { ...makeGrid(20, 5), onPaste });
      mustCell(2, 1).focus();

      await fireEvent.paste(mustCell(2, 1), {
        clipboardData: clipboard("").data,
      });

      expect(onPaste).not.toHaveBeenCalled();
    });
  });

  describe("frozen rows and columns", () => {
    it("paints frozen columns after the row headers, at their own offsets", () => {
      render(DataGrid, { ...makeGrid(20, 6), frozenColumns: 2 });

      const frozen = mustCell(5, 1);
      expect(frozen).toHaveClass("bx--data-grid__frozen");
      expect(frozen).toHaveClass("bx--data-grid__frozen--edge");
      expect(mustCell(5, 0)).not.toHaveClass("bx--data-grid__frozen--edge");
      expect(mustCell(5, 2)).not.toHaveClass("bx--data-grid__frozen");
      // 48px of row headers, then one 100px column.
      expect(frozen.style.getPropertyValue("--ccs-data-grid-x")).toBe("148px");
    });

    it("keeps frozen rows painted however far the body scrolls", async () => {
      render(DataGrid, { ...makeGrid(1000, 4), frozenRows: 2 });
      const grid = screen.getByRole("grid");

      await scrollTo(grid, 32 * 500);

      const rows = screen.getAllByRole("row");
      expect(rows[0]).toHaveAttribute("aria-rowindex", "1");
      expect(rows[1]).toHaveClass("bx--data-grid__row--frozen");
      expect(rows[2]).toHaveClass("bx--data-grid__row--frozen-edge");
      expect(cell(0, 0)).not.toBeNull();
      expect(cell(1, 0)).not.toBeNull();
      expect(cell(2, 0)).toBeNull();
      expect(cell(500, 0)).not.toBeNull();
    });
  });

  describe("typing in cells", () => {
    const toNumber = (text: string) => (text === "" ? null : Number(text));

    /** Column 1 takes numbers, column 2 any text, except in row 2. */
    function makeEditable() {
      const { rows, columns } = makeGrid(4, 3);
      return {
        rows: rows.map((row, i) => ({ ...row, c1: i * 10 })),
        columns: [
          columns[0],
          { ...columns[1], editable: true, parse: toNumber },
          {
            ...columns[2],
            editable: (row: Record<string, unknown>) => row.c1 !== 20,
          },
        ],
      };
    }

    function setup(at: [number, number]) {
      const details: unknown[] = [];
      render(DataGrid, {
        ...makeEditable(),
        activeCell: { row: at[0], column: at[1] },
        onEdit: ({ detail }: CustomEvent) => details.push(detail),
      });
      mustCell(...at).focus();
      return details;
    }

    const editor = () => screen.getByRole<HTMLInputElement>("textbox");

    it("replaces the value by typing, and moves down on Enter", async () => {
      const details = setup([1, 1]);

      await user.keyboard("42{Enter}");

      expect(details).toEqual([
        {
          type: "type",
          refused: 0,
          changes: [{ row: 1, column: 1, key: "c1", value: 42, previous: 10 }],
        },
      ]);
      expect(mustCell(2, 1)).toHaveFocus();
      expect(screen.queryByRole("textbox")).toBeNull();
    });

    it("opens the value on F2, and Tab saves and moves across", async () => {
      const details = setup([1, 1]);

      await user.keyboard("{F2}");
      expect(editor()).toHaveValue("10");
      expect(editor()).toHaveAccessibleName("Column 1");
      await user.keyboard("5{Tab}");

      expect(details).toMatchObject([{ changes: [{ value: 105 }] }]);
      expect(mustCell(1, 2)).toHaveFocus();
    });

    it("goes back on Escape, and says nothing for the same value", async () => {
      const details = setup([1, 1]);

      await user.keyboard("7{Escape}");
      expect(mustCell(1, 1)).toHaveFocus();
      await user.keyboard("{Enter}{Enter}");

      expect(details).toEqual([]);
      expect(active()).toBe("2,1");
    });

    it("stays open for a text the column can't take", async () => {
      const details = setup([1, 1]);

      await user.keyboard("abc{Enter}");

      expect(editor()).toHaveFocus();
      expect(editor()).toBeInvalid();
      expect(announced()).toHaveTextContent("This value can't be used here");
      await user.clear(editor());
      await user.keyboard("3{Enter}");
      expect(details).toMatchObject([{ changes: [{ value: 3 }] }]);
    });

    it("stays with its row when rows come before it, and goes with it", async () => {
      const details: unknown[] = [];
      const { rows, columns } = makeEditable();
      const { rerender } = render(DataGrid, {
        rows,
        columns,
        activeCell: { row: 1, column: 1 },
        onEdit: ({ detail }: CustomEvent) => details.push(detail),
      });
      mustCell(1, 1).focus();
      await user.keyboard("4");

      const first = { c0: "new", c1: 7, c2: "new" };
      await rerender({ rows: [first, ...rows] });
      await settle();
      expect(editor()).toHaveFocus();
      await user.keyboard("2{Enter}");
      expect(details).toMatchObject([
        { changes: [{ row: 2, value: 42, previous: 10 }] },
      ]);

      await user.keyboard("5");
      await rerender({ rows: rows.slice(0, 2) });
      await settle();
      expect(screen.queryByRole("textbox")).toBeNull();
      expect(details).toHaveLength(1);
      expect(mustCell(1, 1)).toHaveFocus();
    });

    it("saves when focus leaves the grid", async () => {
      const details = setup([1, 2]);

      await user.keyboard("done");
      await user.click(screen.getByRole("button", { name: "Outside" }));

      expect(details).toMatchObject([{ changes: [{ value: "done" }] }]);
    });

    it("leaves a cell that isn't editable alone, and says so", async () => {
      const details = setup([2, 2]);

      await user.keyboard("x{Delete}{F2}");

      expect(details).toEqual([]);
      expect(screen.queryByRole("textbox")).toBeNull();
      expect(mustCell(2, 2)).toHaveAttribute("aria-readonly", "true");
      expect(mustCell(1, 2)).not.toHaveAttribute("aria-readonly");
      expect(screen.getByRole("grid")).not.toHaveAttribute("aria-readonly");
    });

    it("clears and cuts the editable cells of a range in one change", async () => {
      const details = setup([1, 1]);
      await user.keyboard("{Shift>}{ArrowRight}{ArrowDown}{/Shift}{Delete}");

      expect(details).toEqual([
        {
          type: "clear",
          refused: 1,
          changes: [
            { row: 1, column: 1, key: "c1", value: null, previous: 10 },
            { row: 1, column: 2, key: "c2", value: "", previous: "r1c2" },
            { row: 2, column: 1, key: "c1", value: null, previous: 20 },
          ],
        },
      ]);

      const setData = vi.fn();
      await fireEvent.cut(mustCell(1, 1), { clipboardData: { setData } });
      expect(setData).toHaveBeenCalledWith("text/plain", "10\tr1c2\n20\tr2c2");
      expect(details[1]).toMatchObject({ type: "cut", refused: 1 });
    });

    it("parses a paste, and tells how many cells it left alone", async () => {
      const details = setup([1, 0]);

      await fireEvent.paste(mustCell(1, 0), {
        clipboardData: { getData: () => "name\t7\tnote\nname\tseven\tnote" },
      });

      expect(details).toEqual([
        {
          type: "paste",
          refused: 4,
          changes: [
            { row: 1, column: 1, key: "c1", value: 7, previous: 10 },
            {
              row: 1,
              column: 2,
              key: "c2",
              value: "note",
              previous: "r1c2",
            },
          ],
        },
      ]);
      expect(announced()).toHaveTextContent(
        "Pasted 2 rows by 3 columns. 4 cells not changed",
      );
    });
  });

  describe("changes that aren't saved", () => {
    const columns = [
      { key: "team" },
      {
        key: "budget",
        editable: true,
        parse: (text: string) => (text === "" ? null : Number(text)),
        format: (value: number | null) => (value === null ? "" : `$${value}`),
      },
      {
        key: "note",
        editable: (row: Record<string, unknown>) => row.budget !== 0,
      },
    ];
    const rows = [
      { id: "a", team: "Payments", budget: 100, note: "" },
      { id: "b", team: "Platform", budget: 200, note: "late" },
      { team: "No id", budget: 300, note: "" },
    ];
    const written = () => screen.getByTestId("changes").textContent;

    function setup(props: Record<string, unknown> = {}) {
      const details: unknown[] = [];
      const view = render(DataGrid, {
        rows,
        columns,
        changes: {},
        activeCell: { row: 0, column: 1 },
        onEdit: ({ detail }: CustomEvent) => details.push(detail),
        ...props,
      });
      mustCell(0, 1).focus();
      return { ...view, details };
    }

    it("writes an edit, and drops it when the saved value is back", async () => {
      const first = {};
      const { details } = setup({ changes: first });

      await user.keyboard("150{Enter}");
      expect(written()).toBe('{"a":{"budget":150}}');
      expect(first).toEqual({});
      expect(mustCell(0, 1)).toHaveTextContent("150");

      mustCell(0, 1).focus();
      await user.keyboard("100{Enter}");
      expect(written()).toBe("{}");
      expect(details).toMatchObject([
        { changes: [{ value: 150, previous: 100 }] },
        { changes: [{ value: 100, previous: 150 }] },
      ]);
    });

    it("writes nothing without `changes`, or when the page refuses", async () => {
      const { unmount } = setup({ changes: undefined });
      await user.keyboard("150{Enter}");
      expect(written()).toBe("null");
      unmount();

      setup({ onEdit: (event: CustomEvent) => event.preventDefault() });
      await user.keyboard("150{Enter}");
      expect(written()).toBe("{}");
    });

    it("writes a paste and a clear, each in one change", async () => {
      setup();

      await fireEvent.paste(mustCell(0, 1), {
        clipboardData: { getData: () => "5\tnew\n200\tlate\n7\tx" },
      });
      // Row 1 has its saved values, and row 2 has no id.
      expect(written()).toBe('{"a":{"budget":5,"note":"new"}}');

      await user.keyboard("{Delete}");
      // The note was empty before.
      expect(written()).toBe(
        '{"a":{"budget":null},"b":{"budget":null,"note":""}}',
      );
    });

    it("keeps the changes of rows that aren't loaded", async () => {
      setup({ changes: { z: { budget: 1 } } });
      await user.keyboard("5{Enter}");
      expect(written()).toBe('{"z":{"budget":1},"a":{"budget":5}}');
    });

    it("shows, copies and opens the new value, and reads the old one", async () => {
      render(DataGridWithText, {
        rows,
        columns,
        changes: { a: { budget: 0, note: "cut" }, b: { budget: null } },
      });

      expect(
        screen.getByRole("gridcell", { name: "$0 Changed, was $100" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("gridcell", { name: "cut Changed, was empty" }),
      ).toHaveAttribute("aria-readonly", "true");
      expect(mustCell(1, 2)).toHaveAccessibleName("late");

      const setData = vi.fn();
      mustCell(0, 1).focus();
      await tick();
      await fireEvent.copy(mustCell(0, 1), { clipboardData: { setData } });
      expect(setData).toHaveBeenCalledWith("text/plain", "$0");
      await user.keyboard("{F2}");
      expect(screen.getByRole("textbox")).toHaveValue("0");
    });

    it("drops the marks when the page sets `{}`", async () => {
      const { rerender } = setup({ changes: { a: { budget: 0 } } });
      expect(mustCell(0, 1)).toHaveTextContent("Changed, was $100");
      await rerender({ changes: {} });
      expect(mustCell(0, 1)).not.toHaveTextContent("Changed");
    });
  });

  it("keeps a footer row out of the selection", async () => {
    const { rows, columns } = makeGrid(3, 2);
    render(DataGrid, { rows, columns, footerRow: { c0: "Total" } });
    const grid = screen.getByRole("grid");

    expect(grid).toHaveAttribute("aria-rowcount", "5");
    const footer = screen.getByRole("gridcell", { name: "Total" });
    expect(footer.closest('[role="row"]')).toHaveAttribute(
      "aria-rowindex",
      "5",
    );
    expect(footer).not.toHaveAttribute("tabindex");

    mustCell(0, 0).focus();
    await user.keyboard("{Control>}a{/Control}");
    expect(selection()).toBe("0,0:2,1");
  });

  describe("column headers", () => {
    const grouped = (count: number) => {
      const { rows, columns } = makeGrid(20, count);
      return {
        rows,
        columns: columns.map((column, c) => ({
          ...column,
          group: c === 0 ? undefined : c < 3 ? "Q1" : "Q2",
        })),
      };
    };

    it("puts a heading over neighbors in a group, above the columns", () => {
      render(DataGrid, { ...grouped(5), frozenColumns: 2 });
      const grid = screen.getByRole("grid");
      const [first, second] = within(grid, "row");

      // Q1 is split where the frozen columns end.
      expect(
        within(first, "columnheader").map((node) => [
          node.textContent?.trim(),
          node.getAttribute("aria-colindex"),
          node.getAttribute("aria-colspan"),
        ]),
      ).toEqual([
        ["Q1", "3", "1"],
        ["Q1", "4", "1"],
        ["Q2", "5", "2"],
      ]);
      expect(second).toHaveAttribute("aria-rowindex", "2");
      expect(within(second, "columnheader")).toHaveLength(6);
      expect(mustCell(0, 0).closest('[role="row"]')).toHaveAttribute(
        "aria-rowindex",
        "3",
      );
      expect(grid).toHaveAttribute("aria-rowcount", "22");
    });

    it("selects the columns under a heading, and rows below both", async () => {
      render(DataGrid, grouped(5));
      const grid = screen.getByRole("grid");
      measure(grid);
      const press = async (clientX: number, clientY: number) => {
        await fireEvent.pointerDown(grid, { clientX, clientY, pointerId: 1 });
        await fireEvent.pointerUp(grid, { pointerId: 1 });
      };

      await press(48 + 250, 10);
      expect(selection()).toBe("0,1:19,2");
      await press(48 + 250, 32 + 10);
      expect(selection()).toBe("0,2:19,2");
      await press(48 + 250, 64 + 10);
      expect(active()).toBe("0,2");
    });

    it("sorts up, down and not at all, and says so", async () => {
      const { rows, columns } = makeGrid(3, 2);
      const details: unknown[] = [];
      render(DataGrid, {
        rows,
        columns: columns.map((column) => ({ ...column, sortable: true })),
        onSort: ({ detail }: CustomEvent) => details.push(detail),
      });
      const header = screen.getByRole("columnheader", { name: "Column 1" });
      const button = screen.getByRole("button", { name: "Sort by Column 1" });
      expect(header).toHaveAttribute("aria-sort", "none");

      await user.click(button);
      expect(header).toHaveAttribute("aria-sort", "ascending");
      expect(announced()).toHaveTextContent("Sorted by Column 1, ascending");
      await user.click(button);
      expect(header).toHaveAttribute("aria-sort", "descending");
      await user.click(button);
      expect(announced()).toHaveTextContent("Not sorted");

      expect(details).toEqual([
        { key: "c1", direction: "ascending" },
        { key: "c1", direction: "descending" },
        { key: null, direction: "none" },
      ]);
      expect(selection()).toBe("none");
      expect(mustCell(0, 0)).toHaveTextContent("r0c0");
    });

    it("doesn't sort while a cell holds a text that can't be used", async () => {
      const { rows, columns } = makeGrid(3, 1);
      const onSort = vi.fn();
      render(DataGrid, {
        rows,
        columns: [
          {
            ...columns[0],
            sortable: true,
            editable: true,
            parse: () => undefined,
          },
        ],
        onSort,
      });
      mustCell(0, 0).focus();
      await user.keyboard("x");

      await user.click(
        screen.getByRole("button", { name: "Sort by Column 0" }),
      );

      expect(onSort).not.toHaveBeenCalled();
      expect(screen.getByRole("textbox")).toBeInvalid();
    });

    it("keeps the sort when the page cancels it", async () => {
      const { rows, columns } = makeGrid(3, 1);
      render(DataGrid, {
        rows,
        columns: [{ ...columns[0], sortable: true }],
        onSort: (event: CustomEvent) => event.preventDefault(),
      });

      await user.click(
        screen.getByRole("button", { name: "Sort by Column 0" }),
      );

      expect(
        screen.getByRole("columnheader", { name: "Column 0" }),
      ).toHaveAttribute("aria-sort", "none");
    });

    it("reaches the sort buttons with the arrow keys", async () => {
      const { rows, columns } = makeGrid(3, 4);
      render(DataGrid, {
        rows,
        // Column 2 has no button to stop at.
        columns: columns.map((column, c) => ({ ...column, sortable: c !== 2 })),
        activeCell: { row: 0, column: 1 },
      });
      mustCell(0, 1).focus();
      const button = (column: number) =>
        screen.getByRole("button", { name: `Sort by Column ${column}` });
      expect(button(1)).toHaveAttribute("tabindex", "-1");

      await user.keyboard("{ArrowUp}");
      expect(button(1)).toHaveFocus();
      await user.keyboard("{ArrowRight}");
      expect(button(3)).toHaveFocus();
      await user.keyboard("{ArrowLeft}{ArrowLeft}");
      expect(button(0)).toHaveFocus();
      await user.keyboard("{ArrowDown}");
      expect(mustCell(0, 0)).toHaveFocus();
    });
  });

  describe("rows that haven't loaded", () => {
    /** 1000 rows, with only the first `loaded` there. */
    function partial(loaded: number) {
      const { rows, columns } = makeGrid(loaded, 2);
      return { rows, columns, totalRows: 1000 };
    }

    it("asks once for the missing rows in view and a screen around", async () => {
      const onRequest = vi.fn();
      const { rerender } = render(DataGrid, { ...partial(5), onRequest });
      await settle();
      expect(screen.getByRole("grid")).toHaveAttribute("aria-rowcount", "1001");
      expect(onRequest.mock.calls).toEqual([[{ startRow: 5, endRow: 19 }]]);

      await rerender(partial(50));
      await scrollTo(screen.getByRole("grid"), 3200);
      expect(onRequest.mock.calls.slice(1)).toEqual([
        [{ startRow: 90, endRow: 119 }],
      ]);
    });

    it("shows the rows in view when a filter leaves far fewer", async () => {
      const { columns } = makeGrid(1, 2);
      const { rerender } = render(DataGrid, { columns, totalRows: 2_000_000 });
      await settle();
      const grid = screen.getByRole("grid");
      await scrollTo(grid, 80_000);
      expect(cell(2500, 0)).not.toBeNull();
      await scrollTo(grid, 4_000_000);
      expect(cell(2500, 0)).toBeNull();

      // The browser puts the scrollbar at the end of the shorter pane.
      Object.defineProperty(grid, "scrollTop", { value: 80_000 });
      await rerender({ totalRows: 5000 });
      await settle();
      expect(cell(2500, 0)).not.toBeNull();
    });

    it("asks for the frozen rows first", async () => {
      const onRequest = vi.fn();
      const rows: Record<string, unknown>[] = [];
      render(DataGrid, {
        ...partial(0),
        rows,
        frozenRows: 2,
        onRequest,
      });
      await settle();
      expect(onRequest).toHaveBeenLastCalledWith({ startRow: 0, endRow: 1 });
    });

    it("puts a placeholder in a missing row, and reads the focused one out when it arrives", async () => {
      const { rerender } = render(DataGrid, {
        ...partial(2),
        activeCell: { row: 3, column: 1 },
      });
      await settle();
      expect(mustCell(3, 1)).toHaveTextContent(/^Loading$/);
      await rerender({ rowsFailed: true });
      expect(mustCell(3, 1)).toHaveTextContent(/^Not loaded$/);
      mustCell(3, 1).focus();

      await rerender({ ...partial(10), rowsFailed: false });
      expect(mustCell(3, 1)).toHaveFocus();
      await settle();
      expect(announced()).toHaveTextContent("r3c1");
    });

    it("copies, pastes and clears nothing over missing rows, and says so", async () => {
      const onCopy = vi.fn();
      const onPaste = vi.fn();
      const onEdit = vi.fn();
      const { columns, ...rest } = partial(2);
      render(DataGrid, {
        ...rest,
        columns: columns.map((column) => ({ ...column, editable: true })),
        activeCell: { row: 1, column: 0 },
        onCopy,
        onPaste,
        onEdit,
      });
      await settle();
      mustCell(1, 0).focus();
      await user.keyboard("{Shift>}{ArrowDown}{/Shift}");
      const setData = vi.fn();

      await fireEvent.cut(mustCell(1, 0), { clipboardData: { setData } });
      expect(announced()).toHaveTextContent("haven't loaded yet");
      expect(onCopy.mock.calls[0][0].detail).toMatchObject({
        missing: true,
        matrix: [],
      });
      await fireEvent.paste(mustCell(1, 0), {
        clipboardData: { getData: () => "x" },
      });
      await user.keyboard("{Delete}");

      expect(setData).not.toHaveBeenCalled();
      expect(onPaste).not.toHaveBeenCalled();
      expect(onEdit).not.toHaveBeenCalled();
    });

    it("follows the last row with three placeholders when more may come", async () => {
      const onRequest = vi.fn();
      render(DataGrid, { ...makeGrid(4, 2), hasMore: true, onRequest });
      await settle();
      expect(screen.getByRole("grid")).toHaveAttribute("aria-rowcount", "-1");
      expect(mustCell(6, 0)).toHaveTextContent("Loading");
      expect(cell(7, 0)).toBeNull();
      expect(onRequest.mock.calls).toEqual([[{ startRow: 4, endRow: 6 }]]);
    });
  });

  describe("column widths", () => {
    const handle = (column: number) =>
      screen.getByRole("separator", { name: `Resize Column ${column}` });
    const widths = () =>
      [0, 1, 2].map((column) => mustCell(0, column).style.width);

    function setup(props = {}) {
      const { rows, columns } = makeGrid(3, 3);
      const details: unknown[] = [];
      render(DataGrid, {
        rows,
        // The last one takes the 552px that the grid has for columns.
        columns: columns.map((column, c) => ({ ...column, grow: c === 2 })),
        resizable: true,
        activeCell: { row: 0, column: 1 },
        onResize: ({ detail }: CustomEvent) => details.push(detail),
        ...props,
      });
      measure(screen.getByRole("grid"));
      return details;
    }

    it("follows a drag, and keeps the other columns as they are", async () => {
      const details = setup();
      await settle();
      expect(widths()).toEqual(["100px", "100px", "352px"]);
      const grid = screen.getByRole("grid");

      await fireEvent.pointerDown(handle(1), { clientX: 248, pointerId: 1 });
      await fireEvent.pointerMove(grid, { clientX: 298, pointerId: 1 });
      expect(widths()).toEqual(["100px", "150px", "352px"]);
      expect(details).toEqual([]);
      await fireEvent.pointerUp(grid, { pointerId: 1 });

      expect(details).toEqual([
        { key: "c1", width: 150, widths: { c0: 100, c1: 150, c2: 352 } },
      ]);
      expect(widths()).toEqual(["100px", "150px", "352px"]);
      expect(selection()).toBe("none");
    });

    it("puts the width back on Escape, and when the page cancels", async () => {
      setup({ onResize: (event: CustomEvent) => event.preventDefault() });
      await settle();
      const grid = screen.getByRole("grid");
      expect(grid).not.toContainElement(
        document.activeElement as HTMLElement | null,
      );

      await fireEvent.pointerDown(handle(0), { clientX: 148, pointerId: 1 });
      await fireEvent.pointerMove(grid, { clientX: 198, pointerId: 1 });
      expect(widths()[0]).toBe("150px");
      await user.keyboard("{Escape}");
      expect(widths()[0]).toBe("100px");
      await fireEvent.pointerUp(grid, { pointerId: 1 });

      await fireEvent.pointerDown(handle(0), { clientX: 148, pointerId: 1 });
      await fireEvent.pointerMove(grid, { clientX: 198, pointerId: 1 });
      await fireEvent.pointerUp(grid, { pointerId: 1 });
      expect(widths()[0]).toBe("100px");
    });

    it("reaches the header from the cell that says there are no rows", async () => {
      const { columns } = makeGrid(1, 3);
      setup({
        rows: [],
        activeCell: null,
        columns: columns.map((column, c) => ({ ...column, sortable: c === 1 })),
      });
      await settle();
      const empty = screen.getByRole("gridcell");
      empty.focus();

      await user.keyboard("{ArrowUp}");
      expect(handle(0)).toHaveFocus();
      await user.keyboard("{ArrowDown}");
      expect(empty).toHaveFocus();
    });

    it("changes with the arrow keys, from the header above the cell", async () => {
      const { rows, columns } = makeGrid(3, 3);
      setup({
        rows,
        columns: columns.map((column, c) => ({
          ...column,
          sortable: c === 1,
          columnResizable: c !== 2,
        })),
      });
      await settle();
      expect(screen.getAllByRole("separator")).toHaveLength(2);
      mustCell(0, 1).focus();

      await user.keyboard("{ArrowUp}");
      expect(
        screen.getByRole("button", { name: "Sort by Column 1" }),
      ).toHaveFocus();
      await user.keyboard("{ArrowUp}");
      expect(handle(1)).toHaveFocus();
      await user.keyboard("{ArrowRight}{Shift>}{ArrowRight}{/Shift}");
      expect(handle(1)).toHaveAttribute("aria-valuenow", "150");
      await user.keyboard("{Home}{ArrowLeft}");
      expect(widths()[1]).toBe("64px");
      await user.keyboard("{ArrowDown}");
      expect(mustCell(0, 1)).toHaveFocus();
    });
  });
});

/** The descendants of `node` with `role`. */
function within(node: HTMLElement, role: string) {
  return [...node.querySelectorAll<HTMLElement>(`[role="${role}"]`)];
}
