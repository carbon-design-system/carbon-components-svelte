import { render, screen, waitFor, within } from "@testing-library/svelte";
import { treeItemById } from "../utils/tree-item-by-id";
import { user } from "../utils/user";
import TreeViewMove from "./TreeView.move.test.svelte";

const focused = (id: string) =>
  waitFor(() => expect(treeItemById(id)).toHaveFocus());
const said = (text: string) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").at(-1)).toHaveTextContent(text),
  );
const rows = () =>
  screen
    .getAllByRole("treeitem")
    .filter((row) => !row.closest(".bx--tree-node--hidden"))
    .map((row) => row.dataset.treeRowId);

// The first import compiles them, which can take longer than `waitFor` waits.
beforeAll(async () => {
  await import("carbon-components-svelte/TreeView/TreeViewMove.svelte");
  await import("carbon-components-svelte/TreeView/TreeViewMoveDialog.svelte");
});

describe.each([undefined, true])(
  "TreeView moves (virtualize: %s)",
  (virtualize) => {
    async function mount(props: object = {}) {
      const onEvent = vi.fn();
      const { component } = render(TreeViewMove, {
        props: { virtualize, onEvent, ...props },
      });
      await waitFor(() =>
        expect(screen.getByRole("tree")).toHaveClass("bx--tree--movable"),
      );
      return { component, onEvent };
    }
    const press = async (id: string, keys: string) => {
      treeItemById(id).focus();
      await user.keyboard(keys);
    };

    it("cuts and pastes a node into a branch, where its name goes, and undoes it", async () => {
      const { onEvent } = await mount();
      const before = rows();

      await press("policy", "{Control>}x{/Control}");
      await said("network-policy.yaml is cut. Paste it into a branch");
      await press("deploy", "{Control>}v{/Control}");

      await focused("policy");
      await said("network-policy.yaml moved to Deployments");
      expect(rows()).toEqual([
        "config",
        "map",
        "off",
        "deploy",
        "api",
        "map-2",
        "policy",
        "secrets",
        "readme",
      ]);
      const from = { parentId: "config", index: 2 };
      const to = { parentId: "deploy", index: 2 };
      expect(onEvent.mock.calls).toEqual([
        ["move", { id: "policy", ...to, from, undo: false }],
      ]);

      await user.keyboard("{Control>}z{/Control}");
      await said("network-policy.yaml is back in Configuration");
      await focused("policy");
      expect(onEvent).toHaveBeenLastCalledWith("move", {
        id: "policy",
        ...from,
        from: to,
        undo: true,
      });
      expect(rows().slice(0, 4)).toEqual(before.slice(0, 4));

      onEvent.mockClear();
      await user.keyboard("{Control>}z{/Control}");
      expect(onEvent).not.toHaveBeenCalled();
    });

    it("pastes next to a leaf, into the branch around it", async () => {
      await mount();
      await press("readme", "{Control>}x{/Control}");
      await press("map", "{Control>}v{/Control}");
      await focused("readme");
      expect(rows().slice(0, 5)).toEqual([
        "config",
        "map",
        "off",
        "policy",
        "readme",
      ]);
    });

    it("forgets what was cut on Escape", async () => {
      const { onEvent } = await mount();
      await press("map", "{Control>}x{/Control}");
      await user.keyboard("{Escape}");
      await said("Nothing moved");
      await press("secrets", "{Control>}v{/Control}");
      expect(onEvent).not.toHaveBeenCalled();
    });

    it.each([
      ["into itself", "config", "config", "Configuration can't go into itself"],
      ["inside itself", "config", "in", "in is inside Configuration"],
      ["a taken name", "map", "deploy", "config-map.yaml is already there"],
      ["a disabled branch", "map", "shut", "shut is disabled"],
      ["a disabled node", "off", "secrets", "off.yaml is disabled"],
      ["what canMove says", "map", "secrets", "Secrets is locked"],
    ])("says why a node can't move: %s", async (_, id, parentId, reason) => {
      const { component, onEvent } = await mount({
        nodes: [
          {
            id: "config",
            text: "Configuration",
            nodes: [
              { id: "map", text: "config-map.yaml" },
              { id: "off", text: "off.yaml", disabled: true },
              { id: "in", text: "in", nodes: [] },
            ],
          },
          {
            id: "deploy",
            text: "Deployments",
            nodes: [{ id: "map-2", text: "config-map.yaml" }],
          },
          { id: "secrets", text: "Secrets", nodes: [] },
          { id: "shut", text: "shut", nodes: [], disabled: true },
        ],
        canMove: (_: unknown, parent: { id: string; text: string } | null) =>
          parent?.id === "secrets" ? `${parent.text} is locked` : true,
      });
      await expect(component.moveNode(id, parentId)).resolves.toBe(false);
      expect(onEvent.mock.calls).toEqual([
        ["refused", { id, parentId, reason }],
      ]);
      await said(reason);
    });

    it("moves a node by one with Alt and an arrow, with an order", async () => {
      const { onEvent } = await mount({ ordered: true });
      await press("map", "{Alt>}{ArrowDown}{/Alt}");
      await waitFor(() =>
        expect(rows().slice(1, 4)).toEqual(["off", "map", "policy"]),
      );
      await focused("map");
      await user.keyboard("{Alt>}{ArrowUp}{/Alt}");
      await waitFor(() =>
        expect(rows().slice(1, 4)).toEqual(["map", "off", "policy"]),
      );

      onEvent.mockClear();
      await user.keyboard("{Alt>}{ArrowUp}{/Alt}");
      await press("policy", "{Alt>}{ArrowDown}{/Alt}");
      expect(onEvent).not.toHaveBeenCalled();
    });

    describe("the dialog", () => {
      const nodes = [
        {
          id: "config",
          text: "Configuration",
          nodes: [
            { id: "map", text: "config-map.yaml" },
            { id: "old", text: "Old", nodes: [] },
          ],
        },
        {
          id: "deploy",
          text: "Deployments",
          nodes: [{ id: "map-2", text: "config-map.yaml" }],
        },
        { id: "secrets", text: "Secrets", nodes: [] },
        { id: "locked", text: "production", nodes: [] },
        { id: "readme", text: "README" },
      ];
      const canMove = (_: unknown, parent: { id: string } | null) =>
        parent?.id === "locked" ? "production is locked" : true;

      it("moves a node to the branch that's picked", async () => {
        const { component, onEvent } = await mount({ nodes, canMove });
        treeItemById("map").focus();
        component.openMoveDialog("map");

        const dialog = within(
          await screen.findByRole("dialog", { name: "Move config-map.yaml" }),
        );
        expect(
          dialog.getAllByRole("treeitem").map((row) => row.dataset.treeRowId),
        ).toEqual([
          "ccs-tree-top",
          "config",
          "old",
          "deploy",
          "secrets",
          "locked",
        ]);
        const submit = dialog.getByRole("button", { name: "Move" });
        expect(submit).toBeDisabled();

        await user.click(dialog.getByText("Secrets"));
        expect(dialog.getByText("Goes to Secrets.")).toBeInTheDocument();
        await user.click(submit);

        await focused("map");
        expect(onEvent.mock.calls).toEqual([
          ["move", expect.objectContaining({ id: "map", parentId: "secrets" })],
        ]);
      });

      it.each([
        ["Configuration", "Now here", "Now here"],
        ["Deployments", "Name taken", "config-map.yaml is already there"],
        ["production", "Can't go here", "production is locked"],
      ])("says why not %s", async (name, note, reason) => {
        const { component } = await mount({ nodes, canMove });
        component.openMoveDialog("map");
        const dialog = within(await screen.findByRole("dialog"));
        const branch = dialog.getByText(name);
        expect(branch.parentElement?.parentElement).toHaveTextContent(note);

        await user.click(branch);
        const hint = document.querySelector(".bx--tree-move__hint");
        expect(hint).toHaveTextContent(reason);
        expect(dialog.getByRole("button", { name: "Move" })).toBeDisabled();
      });

      it("moves a node to the top level", async () => {
        const { component, onEvent } = await mount({ nodes });
        component.openMoveDialog("map");
        const dialog = within(await screen.findByRole("dialog"));
        await user.click(dialog.getByText("Resources"));
        await user.click(dialog.getByRole("button", { name: "Move" }));
        await waitFor(() =>
          expect(onEvent).toHaveBeenCalledWith(
            "move",
            expect.objectContaining({ id: "map", parentId: null }),
          ),
        );
      });
    });

    it("waits for a server before it says that a node moved", async () => {
      let answer = (_saved: boolean) => {};
      const save = () =>
        new Promise<void>((resolve, reject) => {
          answer = (saved) => (saved ? resolve() : reject(new Error("No")));
        });
      const { component } = await mount({ save });

      const refused = component.moveNode("map", "secrets");
      answer(false);
      await expect(refused).resolves.toBe(false);
      expect(screen.queryByText(/moved to/)).not.toBeInTheDocument();
      await expect(component.undoMove()).resolves.toBe(false);

      treeItemById("map").focus();
      const moved = component.moveNode("map", "secrets");
      answer(true);
      await expect(moved).resolves.toBe(true);
      await said("config-map.yaml moved to Secrets");
      await focused("map");
    });
  },
);
