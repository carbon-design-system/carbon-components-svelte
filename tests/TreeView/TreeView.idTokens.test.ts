import { render, screen } from "@testing-library/svelte";
import TreeView from "./TreeView.idTokens.test.svelte";

const brokenReferences = () =>
  ["aria-owns", "aria-labelledby"].flatMap((name) =>
    Array.from(document.querySelectorAll(`[${name}]`)).flatMap((element) =>
      (element.getAttribute(name) ?? "")
        .split(/\s+/)
        .filter((id) => !document.getElementById(id)),
    ),
  );

describe("TreeView ids with a space", () => {
  it("points every reference of a row at an element", () => {
    render(TreeView);

    expect(
      screen.getByRole("group", { name: "AI and analytics" }),
    ).toBeInTheDocument();
    expect(brokenReferences()).toEqual([]);
  });

  it.each([false, true])(
    "names a row that has a menu (virtualized: %s)",
    (virtualize) => {
      render(TreeView, { props: { menu: true, virtualize } });

      expect(
        screen.getByRole("treeitem", {
          name: /^AI and analytics\s*, 1 of 2 checked\s*, 2h$/,
        }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("treeitem", { name: /^Db2/ }),
      ).toBeInTheDocument();
    },
  );
});
