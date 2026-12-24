import { render, screen, waitFor, within } from "@testing-library/svelte";
import type { ComponentProps } from "svelte";
import { user } from "../utils/user";
import ToolbarColumnSettings from "./ToolbarColumnSettings.test.svelte";

const trigger = () => screen.getByRole("button", { name: "Columns" });
const panel = () => screen.getByRole("dialog", { name: "Columns" });
const columns = () =>
  screen.getAllByRole("columnheader").map((th) => th.textContent?.trim());
const listed = () =>
  within(panel())
    .getAllByRole("list")
    .map(
      (list) =>
        `${list.getAttribute("aria-label")}: ${within(list)
          .getAllByRole("checkbox")
          .map((box) => (box as HTMLInputElement).labels?.[0].textContent)
          .map((text) => text?.trim())
          .join()}`,
    );

async function open(props?: ComponentProps<ToolbarColumnSettings>) {
  const change = vi.fn();
  const close = vi.fn();
  render(ToolbarColumnSettings, { props: { change, close, ...props } });
  await user.click(trigger());
  await waitFor(() => expect(panel()).toContainElement(focused()));
  return { change, close };
}

const focused = () => document.activeElement as HTMLElement;

async function pick(column: string, item: string) {
  await user.click(
    screen.getByRole("button", { name: `Move or pin ${column}` }),
  );
  await user.click(await screen.findByRole("menuitem", { name: item }));
}

describe("ToolbarColumnSettings", () => {
  it("lists the columns as the table shows them", async () => {
    await open();
    expect(listed()).toEqual([
      "Pinned to start: Order",
      "Not pinned: Supplier,Owner,Site",
    ]);
    expect(within(panel()).getByText("4 of 4 shown")).toBeInTheDocument();
  });

  it("hides a column at once, but not a locked one or the last one", async () => {
    const { change } = await open({ lockedKeys: ["id"] });
    expect(screen.getByRole("checkbox", { name: "Order" })).toBeDisabled();

    await user.click(screen.getByRole("checkbox", { name: "Owner" }));
    expect(columns()).toEqual(["Order", "Supplier", "Site", "Actions"]);
    expect(change).toHaveBeenCalledTimes(1);
    expect(change.mock.calls[0][0].detail.settings).toEqual({
      order: ["id", "supplier", "owner", "site", "actions"],
      hidden: ["owner"],
      pinned: { start: ["id"], end: ["actions"] },
    });
  });

  it("disables the checkbox of the last column left", async () => {
    await open({
      headers: [
        { key: "id", value: "Order" },
        { key: "site", value: "Site", columnHidden: true },
      ],
    });
    expect(screen.getByRole("checkbox", { name: "Order" })).toBeDisabled();
    expect(screen.getByRole("checkbox", { name: "Site" })).toBeEnabled();
    // Without a pin there is one list.
    expect(listed()).toEqual(["Columns: Order,Site"]);
  });

  it("moves and pins a column from its menu, and keeps the focus on it", async () => {
    const { change } = await open();

    await pick("Site", "Move up");
    expect(columns()).toEqual([
      "Order",
      "Supplier",
      "Site",
      "Owner",
      "Actions",
    ]);
    await waitFor(() =>
      expect(focused()).toHaveAccessibleName("Move or pin Site"),
    );
    await waitFor(() =>
      expect(
        screen.getByText("Site, position 3 of 4", { exact: true }),
      ).toBeInTheDocument(),
    );

    await pick("Site", "Pin to start");
    expect(listed()).toEqual([
      "Pinned to start: Order,Site",
      "Not pinned: Supplier,Owner",
    ]);
    expect(focused()).toHaveAccessibleName("Move or pin Site");
    await waitFor(() =>
      expect(
        screen.getByText("Site pinned to start. Site, position 2 of 4"),
      ).toBeInTheDocument(),
    );

    await pick("Order", "Unpin");
    expect(listed()[1]).toBe("Not pinned: Order,Supplier,Owner");
    await pick("Order", "Pin to end");
    // Before the actions, which the panel leaves out
    expect(columns()).toEqual([
      "Site",
      "Supplier",
      "Owner",
      "Order",
      "Actions",
    ]);
    expect(change).toHaveBeenCalledTimes(4);
  });

  it("goes back to the columns it started with, or to its defaults", async () => {
    const { change } = await open();
    const reset = screen.getByRole("button", { name: "Reset columns" });
    await user.click(reset);
    expect(change).not.toHaveBeenCalled();

    await pick("Site", "Pin to start");
    await user.click(reset);
    expect(columns()).toEqual([
      "Order",
      "Supplier",
      "Owner",
      "Site",
      "Actions",
    ]);
  });

  it("resets to `defaultSettings`", async () => {
    await open({
      defaultSettings: { order: ["site"], hidden: ["owner"] },
    });
    await user.click(screen.getByRole("button", { name: "Reset columns" }));
    expect(columns()).toEqual(["Order", "Site", "Supplier", "Actions"]);
  });

  it("closes on Escape, on Tab past its end, and on a click outside", async () => {
    const { close } = await open();
    await user.click(screen.getByRole("button", { name: "Move or pin Site" }));
    await screen.findByRole("menu");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(panel()).toBeInTheDocument();
    expect(focused()).toHaveAccessibleName("Move or pin Site");

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(trigger()).toHaveFocus();

    await user.click(trigger());
    screen.getByRole("button", { name: "Move or pin Site" }).focus();
    await user.tab();
    expect(screen.queryByRole("dialog")).toBeNull();

    await user.click(trigger());
    await user.click(screen.getByRole("cell", { name: "Halden" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(close.mock.calls.map(([event]) => event.detail.trigger)).toEqual([
      "escape-key",
      "tab-key",
      "outside-click",
    ]);
  });

  it("fits and resets the widths of a resizable table", async () => {
    const resize = vi.fn();
    await open({ resizable: true, resize, columnWidths: { supplier: 300 } });
    const width = () =>
      document.querySelector<HTMLElement>("col:nth-child(2)")?.style.width;
    expect(width()).toBe("300px");

    await user.click(
      await screen.findByRole("button", { name: "Fit all columns" }),
    );
    expect(resize.mock.calls[0][0].detail).toMatchObject({
      key: null,
      width: null,
      widths: { id: 64, supplier: 64, owner: 64, site: 64 },
    });
    expect(width()).toBe("64px");

    await user.click(screen.getByRole("button", { name: "Reset columns" }));
    expect(resize.mock.calls[1][0].detail.widths).toEqual({});
    expect(document.querySelector("table")?.style.tableLayout).toBe("");
  });

  it("has no button to fit the columns of a table that can't be resized", async () => {
    await open();
    expect(
      screen.queryByRole("button", { name: "Fit all columns" }),
    ).toBeNull();
  });

  it("finds a column from 20 columns on", async () => {
    await open({
      headers: Array.from({ length: 20 }, (_, i) => ({
        key: `f${i}`,
        value: `Field ${i}`,
      })),
    });
    const search = screen.getByRole("searchbox", { name: "Find a column" });
    expect(search).toHaveFocus();
    await user.type(search, "field 19");
    expect(listed()).toEqual(["Columns: Field 19"]);
    // In the whole list, not in what the search found
    await pick("Field 19", "Move up");
    expect(columns().slice(-2)).toEqual(["Field 19", "Field 18"]);
    await user.type(search, "x");
    expect(screen.getByText("No columns match “field 19x”.")).toBeVisible();
  });
});
