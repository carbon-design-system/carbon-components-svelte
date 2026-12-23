import { act, fireEvent, render, screen } from "@testing-library/svelte";
import DataTableLoading from "./DataTableLoading.test.svelte";
import DataTableLoadingSlot from "./DataTableLoadingSlot.test.svelte";

const rows = [
  { id: "a", name: "db2-prod-1" },
  { id: "b", name: "db2-prod-2" },
];
const newRows = [{ id: "c", name: "db2-prod-3" }];

const skeletonRows = (container: HTMLElement) =>
  container.querySelectorAll(".bx--data-table--skeleton-row");
const formValues = () =>
  new FormData(screen.getByTestId<HTMLFormElement>("form")).getAll("server");
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe("DataTable loading", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows skeleton rows only until the first request ends", async () => {
    const { container, rerender } = render(DataTableLoading, {
      props: { loading: true },
    });

    expect(screen.getByRole("table")).toHaveAttribute("aria-busy", "true");
    expect(skeletonRows(container)).toHaveLength(3);
    expect(screen.queryByText("No servers")).not.toBeInTheDocument();

    await rerender({ loading: false });
    expect(screen.getByRole("table")).not.toHaveAttribute("aria-busy");
    expect(skeletonRows(container)).toHaveLength(0);
    expect(screen.getByRole("cell", { name: "No servers" })).toBeVisible();

    await rerender({ loading: true });
    expect(skeletonRows(container)).toHaveLength(0);
    expect(screen.getByRole("cell", { name: "No servers" })).toBeVisible();
  });

  it("replaces the skeleton rows with the loading slot", async () => {
    const { container, rerender } = render(DataTableLoadingSlot, {
      props: { loading: true },
    });

    expect(skeletonRows(container)).toHaveLength(0);
    expect(screen.getByRole("cell", { name: "Getting servers" })).toBeVisible();

    await rerender({ loading: true, rows });
    expect(screen.queryByText("Getting servers")).not.toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "db2-prod-1" })).toBeVisible();
  });

  it.each([
    ["checkbox", { batchSelection: true }],
    ["checkbox", { batchSelection: true, groupBy: "name" }],
    ["radio", { radio: true }],
  ] as const)(
    "locks each %s in a slow refresh, and keeps its focus and form value",
    async (role, selection) => {
      const { rerender } = render(DataTableLoading, {
        props: { rows, selectedRowIds: ["a"], ...selection },
      });
      const inputs = () => screen.getAllByRole<HTMLInputElement>(role);
      const last = inputs()[inputs().length - 1];
      last.focus();

      await rerender({ loading: true });
      await wait(200);
      expect(last).not.toHaveAttribute("aria-disabled");
      await wait(100);
      const checked = inputs().map((input) => input.checked);
      await Promise.all(inputs().map((input) => fireEvent.click(input)));
      expect(inputs().map((input) => input.checked)).toEqual(checked);
      expect(last).toHaveAttribute("aria-disabled", "true");
      expect(last).toHaveFocus();
      expect(formValues()).toEqual(["a"]);

      await rerender({ loading: false });
      await fireEvent.click(last);
      expect(last.checked).toBe(true);
    },
  );

  it("announces a sort when its rows arrive", async () => {
    const { rerender } = render(DataTableLoading, { props: { rows } });
    const status = screen.getByRole("status");

    await fireEvent.click(screen.getByRole("button", { name: /Name/ }));
    await wait(500);
    expect(status).toHaveTextContent(/^$/);

    await rerender({ rows: newRows, loading: false });
    await wait(0);
    expect(status).toHaveTextContent("Sorted by Name, ascending");
  });

  it("announces a request that takes longer than a second, and its rows", async () => {
    const { rerender } = render(DataTableLoading, { props: { rows } });
    const status = screen.getByRole("status");

    await rerender({ loading: true });
    await wait(900);
    expect(status).toHaveTextContent(/^$/);
    await wait(100);
    expect(status).toHaveTextContent("Loading rows");

    await rerender({ rows: newRows, loading: false });
    await wait(0);
    expect(status).toHaveTextContent("Rows updated");
  });

  it("doesn't report new rows when a request fails", async () => {
    const { rerender } = render(DataTableLoading, { props: { rows } });

    await rerender({ loading: true });
    await wait(1000);
    await rerender({ loading: false });
    await wait(0);
    expect(screen.getByRole("status")).toHaveTextContent(/^$/);
  });
});
