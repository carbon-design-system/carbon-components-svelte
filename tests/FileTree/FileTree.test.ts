import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/svelte";
import type FileTree from "carbon-components-svelte/FileTree/FileTree.svelte";
import { tick } from "svelte";
import { treeItemById } from "../utils/tree-item-by-id";
import { user } from "../utils/user";
import FileTreeTest from "./FileTree.test.svelte";

const isShown = (row: HTMLElement) => !row.closest(".bx--tree-node--hidden");
const rows = () =>
  screen
    .getAllByRole("treeitem")
    .filter(isShown)
    .map((row) => row.dataset.treeRowId);
const nameOf = (id: string) =>
  treeItemById(id).querySelector(".bx--tree-node__label__text")?.textContent;
const focused = (id: string) =>
  waitFor(() => expect(treeItemById(id)).toHaveFocus());

beforeAll(async () => {
  await import("carbon-components-svelte/TreeView/TreeViewMove.svelte");
});

function mount(props: object = {}) {
  const { component, rerender } = render(FileTreeTest, { props });
  const getTree = (component as unknown as { getTree: () => FileTree }).getTree;
  return { tree: getTree(), rerender };
}

describe("FileTree", () => {
  it("keeps the folders of the first row at the top with `stickyParents`", async () => {
    const files = Array.from({ length: 40 }, (_, i) => `src/port/${i}.ts`);
    mount({
      paths: ["src/main.ts", ...files],
      expandedIds: ["src", "src/port"],
      virtualize: { containerHeight: 320 },
      stickyParents: true,
    });
    const tree = screen.getByRole("tree");

    tree.scrollTop = 320;
    await fireEvent.scroll(tree);
    await tick();

    const names = tree.querySelectorAll(
      ".bx--tree-sticky .bx--tree-node__label__text",
    );
    expect([...names].map((name) => name.textContent)).toEqual(["src", "port"]);
  });

  it("lists folders first, then by name, and joins folders with one child", () => {
    mount({ expandedIds: ["platform", "services/ledger/internal/writer"] });

    expect(rows()).toEqual([
      "platform",
      "platform/certs",
      "platform/pgpool",
      "services/ledger/internal/writer",
      "services/ledger/internal/writer/main.go",
      "go.mod",
      "Makefile",
    ]);
    expect(nameOf("services/ledger/internal/writer")).toBe(
      "services / ledger / internal / writer",
    );
  });

  it("puts a file before the ones whose name starts with its own", () => {
    mount({ paths: ["pool_test.go", "pool.go", "v10.sql", "v9.sql"] });

    expect(rows()).toEqual(["pool.go", "pool_test.go", "v9.sql", "v10.sql"]);
  });

  it("gives each folder a row without `joinFolders`", () => {
    mount({ joinFolders: false, expandedIds: ["services", "services/ledger"] });

    expect(rows()).toContain("services/ledger/internal");
    expect(nameOf("services/ledger")).toBe("ledger");
  });

  it("keeps an empty folder, a leading slash and a file only once", () => {
    mount({
      paths: ["/etc/hosts", "/etc/hosts", "/etc/empty/", "/etc//double.conf"],
      expandedIds: ["/etc"],
    });

    expect(rows()).toEqual([
      "/etc",
      "/etc/empty",
      "/etc//double.conf",
      "/etc/hosts",
    ]);
    expect(treeItemById("/etc/empty")).toHaveAttribute("aria-expanded");
  });

  it("says what changed and the problems, and counts them on a closed folder", async () => {
    mount({
      changes: {
        "platform/pgpool/pgpool.go": "added",
        "platform/pgpool/dial.go": "deleted",
        "go.mod": "modified",
      },
      problems: {
        "platform/pgpool/pgpool.go": 2,
        "platform/pgpool/dial.go": 2,
      },
      expandedIds: ["platform"],
    });

    const folder = treeItemById("platform/pgpool");
    expect(folder).toHaveAccessibleName(
      /^pgpool\W+4 problems inside\W+2 changed$/,
    );
    expect(treeItemById("go.mod")).toHaveAccessibleName("go.mod, modified");
    expect(screen.queryByText("3")).not.toBeInTheDocument();

    folder.focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.queryByText(", 2 changed")).not.toBeInTheDocument();
    expect(screen.queryByText(/inside/)).not.toBeInTheDocument();
    expect(
      treeItemById("platform/pgpool/pgpool.go").textContent?.replace(
        /\s+/g,
        " ",
      ),
    ).toContain("pgpool.go 2, 2 problems A, added");
  });

  it("counts only the matches of a search on a closed folder", async () => {
    mount({
      changes: {
        "platform/pgpool/pgpool.go": "added",
        "services/ledger/internal/writer/main.go": "modified",
      },
      problems: { "platform/pgpool/pgpool.go": 2 },
      searchText: "main",
    });
    await tick();
    treeItemById("services/ledger/internal/writer").focus();
    await user.keyboard("{ArrowLeft}");

    expect(
      treeItemById("services/ledger/internal/writer"),
    ).toHaveAccessibleName(/writer, 1 match inside/);
    expect(treeItemById("platform")).toHaveAccessibleName("platform");
  });

  it("has a menu on each row, only with the `menu` slot", async () => {
    mount();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    cleanup();

    mount({ hasMenu: true });
    await user.click(
      screen.getByRole("button", { name: "Actions for go.mod" }),
    );
    expect(
      await screen.findByRole("menuitem", { name: "Copy go.mod" }),
    ).toBeInTheDocument();
  });

  it("keeps the icons of nodes that load", async () => {
    mount({
      paths: ["vendor/"],
      loadChildren: () =>
        Promise.resolve({
          nodes: [{ id: "vendor/lib.go", text: "lib.go" }],
        }),
    });
    treeItemById("vendor").focus();
    await user.keyboard("{ArrowRight}");

    await waitFor(() =>
      expect(
        treeItemById("vendor/lib.go").querySelector("svg"),
      ).toBeInTheDocument(),
    );
  });
});

describe.each([undefined, true])(
  "FileTree edits (virtualize: %s)",
  (virtualize) => {
    it("renames the last folder of a shared row, which stays open and focused", async () => {
      const id = "services/ledger/internal/writer";
      mount({
        virtualize,
        expandedIds: [id],
        selectedIds: [`${id}/main.go`],
      });

      treeItemById(id).focus();
      await user.keyboard("{F2}");
      const field = await screen.findByRole("textbox");
      expect(field).toHaveValue("writer");
      await user.clear(field);
      await user.type(field, "store{Enter}");

      const next = "services/ledger/internal/store";
      await focused(next);
      expect(nameOf(next)).toBe("services / ledger / internal / store");
      expect(rows()).toContain(`${next}/main.go`);
      expect(treeItemById(`${next}/main.go`)).toHaveAttribute(
        "aria-selected",
        "true",
      );
    });

    it("moves a file, focuses it in its new folder, and takes it back", async () => {
      const { tree } = mount({ virtualize, expandedIds: ["platform"] });
      await waitFor(() =>
        expect(screen.getByRole("tree")).toHaveClass("bx--tree--movable"),
      );

      expect(await tree.moveNode("go.mod", "platform/pgpool")).toBe(true);
      await focused("platform/pgpool/go.mod");

      expect(await tree.undoMove()).toBe(true);
      await focused("go.mod");
    });

    it("adds a file with an icon, and a folder", async () => {
      const { tree } = mount({ virtualize });

      tree.addNode("platform/pgpool");
      const field = await screen.findByRole("textbox");
      expect(field.parentElement?.querySelector("svg")).toBeInTheDocument();
      await user.type(field, "tls.go{Enter}");
      await focused("platform/pgpool/tls.go");

      tree.addNode(null, { nodes: [] });
      await user.type(await screen.findByRole("textbox"), "docs{Enter}");
      await focused("docs");
    });

    it("keeps a shared row open when a new file takes it apart", async () => {
      const id = "services/ledger/internal/writer";
      const { rerender } = mount({ virtualize, expandedIds: [id] });

      await rerender({
        paths: [`${id}/main.go`, "services/ledger/README.md"],
      });

      await waitFor(() =>
        expect(rows()).toEqual([
          "services/ledger",
          id,
          `${id}/main.go`,
          "services/ledger/README.md",
        ]),
      );
    });
  },
);
