import { render, screen, within } from "@testing-library/svelte";
import { tick } from "svelte";
import DataTableColumnPriority from "./DataTableColumnPriority.test.svelte";

const HEADER_WIDTH = 100;
let resize: (width: number) => Promise<void>;

/** Each header cell takes 100px; `resize` sets the room the table has. */
function stubLayout() {
  let width = 0;
  const watched = new Map<Element, ResizeObserverCallback>();
  const deliver = (element: Element) =>
    watched.get(element)?.(
      [
        {
          target: element,
          contentRect: { width: element.matches("table") ? 0 : width },
        } as unknown as ResizeObserverEntry,
      ],
      {} as ResizeObserver,
    );
  vi.stubGlobal(
    "ResizeObserver",
    class {
      callback: ResizeObserverCallback;
      constructor(callback: ResizeObserverCallback) {
        this.callback = callback;
      }
      observe(element: Element) {
        watched.set(element, this.callback);
      }
      unobserve(element: Element) {
        watched.delete(element);
      }
      disconnect() {}
    },
  );
  vi.spyOn(
    HTMLTableCellElement.prototype,
    "getBoundingClientRect",
  ).mockReturnValue({ width: HEADER_WIDTH } as DOMRect);
  resize = async (next) => {
    width = next;
    await tick();
    for (const element of [...watched.keys()]) deliver(element);
    await tick();
    await tick();
  };
}

const names = () =>
  screen
    .getAllByRole("columnheader")
    .slice(1)
    .map((header) => header.textContent?.trim());

describe("DataTable column priority", () => {
  beforeEach(stubLayout);
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("drops columns without room, brings them back and tells which", async () => {
    const onColumns = vi.fn();
    render(DataTableColumnPriority, { props: { onColumns } });
    await resize(400);
    expect(names()).toEqual(["Volume", "Size", "Last copy"]);
    expect(onColumns).not.toHaveBeenCalled();

    // The expand column takes 100px too.
    await resize(300);
    expect(names()).toEqual(["Volume", "Size"]);
    expect(onColumns).toHaveBeenLastCalledWith(["volume", "size"], ["copied"]);

    await resize(50);
    expect(names()).toEqual(["Volume"]);

    await resize(900);
    expect(names()).toEqual(["Volume", "Size", "Last copy"]);
    expect(onColumns).toHaveBeenLastCalledWith(
      ["volume", "size", "copied"],
      [],
    );
    expect(onColumns).toHaveBeenCalledTimes(3);
  });

  it("shows what left in the expanded row, above the slot", async () => {
    render(DataTableColumnPriority);
    await resize(200);
    const details = screen.getByText("About archive").closest("td");
    assert(details);
    expect(
      within(details)
        .getAllByRole("definition")
        .map((value) => value.textContent?.trim()),
    ).toEqual(["2048 GB", "Today"]);

    await resize(900);
    expect(screen.queryByRole("definition")).toBeNull();
  });

  it("prints a column that left", async () => {
    render(DataTableColumnPriority, { props: { props: { print: true } } });
    await resize(200);
    window.dispatchEvent(new Event("beforeprint"));
    const printed = document.querySelector(".bx--data-table-print");
    expect(printed).toHaveTextContent("Last copy");
    expect(printed).toHaveTextContent("Yesterday");
    window.dispatchEvent(new Event("afterprint"));
  });

  it("brings columns back when no header has a priority", async () => {
    const onColumns = vi.fn();
    const { rerender } = render(DataTableColumnPriority, {
      props: { onColumns },
    });
    await resize(200);
    await rerender({
      onColumns,
      headers: [
        { key: "volume", value: "Volume" },
        { key: "copied", value: "Last copy" },
      ],
    });
    await tick();
    await tick();
    expect(names()).toEqual(["Volume", "Last copy"]);
    expect(onColumns).toHaveBeenLastCalledWith(["volume", "copied"], []);
  });
});
