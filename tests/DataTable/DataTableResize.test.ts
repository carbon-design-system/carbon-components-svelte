import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import type { ComponentProps } from "svelte";
import { rect } from "../utils/rect";
import DataTableResize from "./DataTableResize.test.svelte";

const handles = () => screen.queryAllByRole("separator");
const cols = () =>
  [...document.querySelectorAll("col")].map((col) => col.style.width);
const saved = () =>
  JSON.parse(document.querySelector("output")?.textContent ?? "");

/** jsdom lays nothing out, so a column is as wide as its `col`, or 100px. */
async function setup(props: Partial<ComponentProps<DataTableResize>> = {}) {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function (this: Element) {
      const at = this instanceof HTMLTableCellElement ? this.cellIndex : -1;
      if (at < 0) return rect({ width: 0 });
      const table = this.closest("table");
      if (table?.style.width === "max-content") return rect({ width: 236.4 });
      const width = /^(\d+)px$/.exec(cols()[at] ?? "")?.[1] ?? 100;
      const x = at * 300 * (document.body.dir === "rtl" ? -1 : 1);
      return rect({ left: x, width: Number(width) });
    },
  );
  const onEvent = vi.fn();
  render(DataTableResize, { props: { onEvent, ...props } });
  await waitFor(() =>
    expect(handles()[0]).toHaveAttribute("aria-valuenow", expect.anything()),
  );
  return onEvent;
}

async function drag(handle: HTMLElement, by: number) {
  await fireEvent.pointerDown(handle, { clientX: 200, pointerId: 1 });
  await fireEvent.pointerMove(handle, { clientX: 200 + by, pointerId: 1 });
}
const drop = (handle: HTMLElement) =>
  fireEvent.pointerUp(handle, { pointerId: 1 });

describe("DataTable resizable", () => {
  afterEach(() => {
    document.body.removeAttribute("dir");
  });

  it("names a handle after its column, and leaves the column's name alone", async () => {
    await setup();

    const [name, region] = handles();
    expect(handles()).toHaveLength(2);
    expect(name).toHaveAccessibleName("Resize column Name");
    expect(name).toHaveAttribute("aria-valuenow", "100");
    expect(region).toHaveAttribute("aria-valuemin", "96");
    expect(region).toHaveAttribute("aria-valuemax", "200");
    expect(screen.getByRole("columnheader", { name: "Name" })).toBeVisible();
  });

  it("resizes one column with `columnResizable` alone", async () => {
    await setup({
      resizable: false,
      headers: [
        { key: "name", value: "Name", columnResizable: true },
        { key: "region", value: "Region" },
      ],
    });
    expect(handles()).toHaveLength(1);
  });

  it("follows the pointer, and reports the widths once it's released", async () => {
    const onEvent = await setup({ sortable: true });
    const [name] = handles();
    expect(document.querySelector("table")?.style.width).toBe("");

    await drag(name, 45);
    expect(cols()).toEqual(["145px", "100px", "100px"]);
    expect(onEvent).not.toHaveBeenCalled();
    expect(saved()).toEqual({});

    await drop(name);
    const widths = { name: 145, region: 100, owner: 100 };
    expect(onEvent.mock.calls).toEqual([
      ["resize", { key: "name", width: 145, widths }],
    ]);
    expect(saved()).toEqual(widths);
    expect(name).toHaveAttribute("aria-valuenow", "145");
  });

  it("keeps the widths after a canceled event, Escape, or a press alone", async () => {
    const onEvent = await setup({ cancel: true });
    const [name] = handles();

    await drag(name, 45);
    await drop(name);
    expect(onEvent).toHaveBeenCalledTimes(1);

    await drag(name, 45);
    await fireEvent.keyDown(name, { key: "Escape" });
    await drop(name);
    await drag(name, 0);
    await drop(name);

    expect(onEvent).toHaveBeenCalledTimes(1);
    expect(saved()).toEqual({});
    expect(cols()).toEqual(["", "", "20%"]);
  });

  it("resizes with the keyboard, within the column's limits", async () => {
    const onEvent = await setup();
    const [, region] = handles();
    const widthAfter = async (init: KeyboardEventInit) => {
      await fireEvent.keyDown(region, init);
      return onEvent.mock.lastCall?.[1].width;
    };

    expect(await widthAfter({ key: "ArrowRight" })).toBe(110);
    expect(await widthAfter({ key: "ArrowRight", shiftKey: true })).toBe(150);
    expect(await widthAfter({ key: "ArrowLeft" })).toBe(140);
    expect(await widthAfter({ key: "End" })).toBe(200);
    expect(await widthAfter({ key: "Home" })).toBe(96);

    await fireEvent.keyDown(region, { key: "ArrowRight", altKey: true });
    await fireEvent.keyDown(region, { key: "Home" });
    expect(onEvent).toHaveBeenCalledTimes(5);
  });

  it("fits a column to its content by a double click or Enter", async () => {
    const onEvent = await setup({ columnWidths: { name: 90 } });
    const [name, region] = handles();
    const table = document.querySelector("table");
    const style = table?.getAttribute("style");

    // A captured pointer's click and double click leave the handle.
    await fireEvent.pointerDown(name, { clientX: 200, pointerId: 1 });
    await drop(name);
    await fireEvent.dblClick(
      document.querySelector("[data-header]")?.closest("div") as HTMLElement,
    );
    expect(onEvent.mock.lastCall?.[1]).toMatchObject({
      key: "name",
      width: 237,
    });

    await fireEvent.keyDown(region, { key: "Enter" });
    expect(onEvent.mock.lastCall?.[1]).toMatchObject({
      key: "region",
      width: 200,
    });
    expect(table).toHaveAttribute("style", style);
    expect(cols().slice(0, 2)).toEqual(["237px", "200px"]);
  });

  it("goes the other way in right-to-left", async () => {
    document.body.setAttribute("dir", "rtl");
    const onEvent = await setup();
    const [name] = handles();

    await drag(name, -30);
    await drop(name);
    expect(onEvent.mock.lastCall?.[1].width).toBe(130);

    await fireEvent.keyDown(name, { key: "ArrowRight" });
    expect(onEvent.mock.lastCall?.[1].width).toBe(120);
  });

  it("doesn't click the header", async () => {
    const onEvent = await setup();
    await fireEvent.click(handles()[0]);
    expect(onEvent).not.toHaveBeenCalled();
  });

  it("resizes a column whose key can't be part of an id", async () => {
    await setup({ headers: [{ key: "full name", value: "Name" }] });
    await fireEvent.keyDown(handles()[0], { key: "ArrowRight" });
    expect(saved()).toEqual({ "full name": 110 });
  });

  it("starts from saved widths, and keeps those of a hidden column", async () => {
    await setup({
      columnWidths: { name: 200, region: 120 },
      headers: [
        { key: "name", value: "Name" },
        { key: "region", value: "Region", columnHidden: true },
        { key: "owner", value: "Owner", width: "20%" },
        { key: "team", value: "Team", width: "8rem" },
      ],
    });
    // A share of the table means nothing once the columns set its width.
    expect(cols()).toEqual(["200px", "10rem", "8rem"]);

    await fireEvent.keyDown(handles()[0], { key: "ArrowRight" });
    expect(saved()).toMatchObject({ name: 210, region: 120 });
  });
});
