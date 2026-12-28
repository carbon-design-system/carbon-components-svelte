<script>
  /**
   * Asks for the branch that a node of a tree moves to.
   * @event {null} close
   * @event {{ id: string | number; parentId: string | number | null }} move
   */

  /**
   * The node that moves, or `null` while the dialog is closed.
   * @type {string | number | null}
   */
  export let id = null;

  /**
   * What it needs from the tree.
   * @type {import("../utils/tree-move.js").TreeMoveModel}
   */
  export let model;

  /**
   * The branch that the tree shows, or `null` for all of it.
   * @type {string | number | null}
   */
  export let rootId = null;

  /** @type {(id: string | number, parentId: string | number | null) => string | null} */
  export let whyNot;

  /** @type {(id: any, params: { name?: string; parent?: string }) => string} */
  export let text;

  /** The name of the top level. */
  export let treeName = "";

  import { createEventDispatcher } from "svelte";
  import Modal from "../Modal/Modal.svelte";
  import { isBranch } from "../utils/tree-move.js";
  import TreeView from "./TreeView.svelte";

  const dispatch = createEventDispatcher();

  /** Stands for the top level, which isn't a node. */
  const TOP_ID = "ccs-tree-top";

  /** @type {string | number | null} */
  let shownId = null;
  let name = "";
  /** @type {string | number | null} */
  let fromId = null;
  /** @type {any[]} */
  let branches = [];
  /** @type {Array<string | number>} */
  let expandedIds = [];
  /** @type {Array<string | number>} */
  let selectedIds = [];

  /** @param {string | number | null} branchId */
  const pickId = (branchId) => branchId ?? TOP_ID;

  /** @param {string | number} picked */
  const branchId = (picked) => (picked === TOP_ID ? null : picked);

  /**
   * Why a branch can't be picked, or `null`.
   * @param {string | number | null} parentId
   * @param {unknown[]} [_changes]
   */
  function findReason(parentId, _changes) {
    if (id === null) return null;
    return parentId === fromId ? text("moveHere", {}) : whyNot(id, parentId);
  }

  /**
   * The reason in a few words, so that the branch's name keeps its room.
   * @param {string | number | null} parentId
   */
  function findNote(parentId) {
    const reason = findReason(parentId);
    if (reason === null || parentId === fromId) return reason;
    const isTaken = model
      .childrenOf(parentId)
      .some((node) => String(node.text) === name);
    return text(isTaken ? "moveTaken" : "moveBlocked", {});
  }

  /**
   * @param {string | number | null} parentId
   * @param {string} label
   * @returns {any}
   */
  function toBranch(parentId, label) {
    // Nothing inside the node itself can take it.
    const inner =
      parentId === id && id !== null
        ? []
        : model
            .childrenOf(parentId)
            .filter(isBranch)
            .map((node) => toBranch(node.id, String(node.text)));
    return {
      id: pickId(parentId),
      text: label,
      badge: findNote(parentId) ?? undefined,
      ...(inner.length > 0 && { nodes: inner }),
    };
  }

  /** @param {string | number | null} nextId */
  function show(nextId) {
    shownId = nextId;
    // The name and the branches stay while the dialog closes.
    if (nextId === null) return;
    name = String(model.getNode(nextId)?.text ?? "");
    fromId = model.parentIdOf(nextId);
    selectedIds = [];
    const rootText =
      rootId === null ? treeName : String(model.getNode(rootId)?.text ?? "");
    branches = [toBranch(rootId, rootText)];
    expandedIds = [pickId(rootId)];
    for (let up = fromId; up !== null; up = model.parentIdOf(up)) {
      expandedIds.push(up);
    }
  }

  $: if (id !== shownId) show(id);
  $: picked = selectedIds.length > 0 ? selectedIds[0] : null;
  $: pickedReason =
    picked === null ? null : findReason(branchId(picked), [id, text, whyNot]);
  $: pickedName = picked === null ? "" : findName(branches, picked);

  /**
   * @param {any[]} nodes
   * @param {string | number} branch
   * @returns {string}
   */
  function findName(nodes, branch) {
    for (const node of nodes) {
      const found =
        node.id === branch ? node.text : findName(node.nodes ?? [], branch);
      if (found) return found;
    }
    return "";
  }
</script>

<Modal
  open={id !== null}
  size="xs"
  modalHeading={text("moveHeading", { name })}
  primaryButtonText={text("moveSubmit", {})}
  primaryButtonDisabled={picked === null || pickedReason !== null}
  secondaryButtonText={text("moveCancelButton", {})}
  shouldSubmitOnEnter={false}
  selectorPrimaryFocus=".bx--tree-move__branches [tabindex='0']"
  on:click:button--secondary={() => dispatch("close")}
  on:close={() => {
    if (id !== null) dispatch("close");
  }}
  on:submit={() => {
    if (id === null || picked === null || pickedReason !== null) return;
    dispatch("move", { id, parentId: branchId(picked) });
  }}
>
  <p class:bx--tree-move__hint={true} aria-live="polite">
    {picked === null
      ? text("movePick", {})
      : (pickedReason ?? text("moveGoes", { parent: pickedName }))}
  </p>
  <div class:bx--tree-move__branches={true}>
    {#key shownId}
      <TreeView
        labelText={text("moveBranches", {})}
        hideLabel
        nodes={branches}
        bind:expandedIds
        bind:selectedIds
      />
    {/key}
  </div>
</Modal>
