import { render, screen } from "@testing-library/svelte";
import { user } from "../utils/user";
import ToolbarExport from "./ToolbarExport.test.svelte";

const readText = (blob: Blob) =>
  new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.readAsText(blob);
  });

describe("ToolbarExport", () => {
  const createObjectURL = vi.fn((_blob: Blob) => "blob:file");
  const names: string[] = [];

  beforeEach(() => {
    names.length = 0;
    createObjectURL.mockClear();
    URL.createObjectURL = createObjectURL as typeof URL.createObjectURL;
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      names.push(this.download);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const openMenu = () =>
    user.click(screen.getByRole("button", { name: "Export" }));

  async function exportAs(format: string) {
    await openMenu();
    await user.click(
      screen.getByRole("menuitem", { name: `Export ${format}` }),
    );
  }

  async function lines() {
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    return (await readText(createObjectURL.mock.calls[0][0])).split("\r\n");
  }

  it("writes the columns and rows in the order the table shows them", async () => {
    render(ToolbarExport);
    await exportAs("CSV");
    expect(await lines()).toEqual([
      "Name,Port",
      "Apple,2",
      "Banana,1",
      "Cherry,1",
      "Date,2",
    ]);
    expect(names).toEqual(["fruit.csv"]);
  });

  it("keeps the rows of a group together", async () => {
    render(ToolbarExport, { props: { groupBy: "port" } });
    await exportAs("CSV");
    expect(await lines()).toEqual([
      "Name,Port",
      "Banana,1",
      "Cherry,1",
      "Apple,2",
      "Date,2",
    ]);
  });

  it.each(["remove", "hide"] as const)(
    "writes the rows that match the search with filterMode %s",
    async (filterMode) => {
      render(ToolbarExport, { props: { filterMode } });
      await user.type(screen.getByRole("searchbox"), "an");
      await exportAs("CSV");
      expect(await lines()).toEqual(["Name,Port", "Banana,1"]);
    },
  );

  it("writes the current page", async () => {
    render(ToolbarExport, {
      props: { menu: { rowScope: "page" }, pageSize: 2, page: 2 },
    });
    await exportAs("CSV");
    expect(await lines()).toEqual(["Name,Port", "Cherry,1", "Date,2"]);
  });

  it("writes the selected rows that match the search", async () => {
    render(ToolbarExport, {
      props: {
        menu: { rowScope: "selected" },
        selectedRowIds: ["d", "c", "a"],
      },
    });
    await user.type(screen.getByRole("searchbox"), "a");
    await exportAs("CSV");
    expect(await lines()).toEqual(["Name,Port", "Banana,1", "Date,2"]);
  });

  it("makes no file when the export event is canceled", async () => {
    const onExport = vi.fn((event: CustomEvent) => event.preventDefault());
    render(ToolbarExport, {
      props: { menu: { rowScope: "page" }, pageSize: 3, onExport },
    });
    await exportAs("JSON");
    expect(onExport.mock.calls[0][0].detail).toEqual({
      format: "json",
      filename: "fruit.json",
      rowScope: "page",
      rows: [
        { id: "b", name: "Apple", port: 2 },
        { id: "c", name: "Banana", port: 1 },
        { id: "a", name: "Cherry", port: 1 },
      ],
    });
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it("disables the formats when there is nothing to export", async () => {
    render(ToolbarExport, { props: { menu: { rowScope: "selected" } } });
    await openMenu();
    for (const item of screen.getAllByRole("menuitem")) {
      expect(item).toHaveAttribute("aria-disabled", "true");
    }
  });

  describe("with a rows function", () => {
    it("waits for the rows, and takes no second export meanwhile", async () => {
      const { promise, resolve } =
        Promise.withResolvers<{ id: string; name: string; port: number }[]>();
      render(ToolbarExport, { props: { menu: { rows: () => promise } } });
      await exportAs("CSV");
      await openMenu();
      expect(
        screen.getByRole("menuitem", { name: "Export CSV" }),
      ).toHaveAttribute("aria-disabled", "true");
      expect(createObjectURL).not.toHaveBeenCalled();
      resolve([{ id: "z", name: "Zucchini", port: 9 }]);
      await vi.waitFor(() => expect(createObjectURL).toHaveBeenCalled());
      expect(await lines()).toEqual(["Name,Port", "Zucchini,9"]);
      expect(
        screen.getByRole("menuitem", { name: "Export CSV" }),
      ).not.toHaveAttribute("aria-disabled", "true");
    });

    it("makes no file when it returns nothing", async () => {
      const onExport = vi.fn();
      render(ToolbarExport, {
        props: { menu: { rows: async () => {} }, onExport },
      });
      await exportAs("CSV");
      expect(onExport).not.toHaveBeenCalled();
      expect(createObjectURL).not.toHaveBeenCalled();
    });
  });
});
