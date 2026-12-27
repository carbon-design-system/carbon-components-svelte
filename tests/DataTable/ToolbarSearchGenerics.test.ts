import { render, screen, waitFor } from "@testing-library/svelte";
import { user } from "../utils/user";
import ToolbarSearchGenerics from "./ToolbarSearchGenerics.test.svelte";
import { getFilteredIds } from "./helpers";

describe("ToolbarSearch Generics", () => {
  it.each([
    { id: "string", table: 1, search: "Phone", expected: ["row-2"] },
    { id: "numeric", table: 2, search: "Electronics", expected: [1, 3] },
    { id: "custom-filtered", table: 3, search: "prod-2", expected: ["prod-2"] },
  ])("binds the filtered $id ids", async ({ table, search, expected }) => {
    render(ToolbarSearchGenerics);

    await user.type(screen.getAllByRole("searchbox")[table - 1], search);
    await waitFor(() => {
      expect(getFilteredIds(`filtered-ids-${table}`)).toEqual(expected);
    });
  });
});
