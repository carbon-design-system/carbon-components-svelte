import { render, screen } from "@testing-library/svelte";
import DataTableSearchView from "./DataTableSearchView.test.svelte";

const names = () =>
  screen
    .queryAllByRole("cell", { name: /Osprey|Kestrel/ })
    .map((cell) => cell.textContent?.trim());

describe("a search on a later page", () => {
  it.each([{}, { sortKey: "name" }, { groupBy: "owner" }] as const)(
    "shows the last page that has rows with %o",
    (props) => {
      render(DataTableSearchView, {
        props: { page: 4, pageSize: 3, value: "kestrel", ...props },
      });
      expect(names()).toEqual(["Kestrel 9"]);
    },
  );

  it("goes back to the given page once the search is cleared", async () => {
    const { rerender } = render(DataTableSearchView, {
      props: { page: 4, pageSize: 3, value: "kestrel" },
    });
    await rerender({ value: "nothing" });
    expect(names()).toEqual([]);

    await rerender({ value: "" });
    expect(names()).toEqual(["Kestrel 9", "Osprey 10", "Osprey 11"]);
  });
});
