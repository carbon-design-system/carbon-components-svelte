<script>
  /**
   * The buttons at the end of a row with `editable` columns.
   * @event {null} open
   * @event {null} keep
   * @event {null} cancel
   * @event {null} undo
   */

  export let open = false;

  /** Set to `true` when the row has values to undo. */
  export let changed = false;

  /** Set to `true` while the row can't be opened or restored. */
  export let locked = false;

  /** @type {"xs" | "sm" | "md" | undefined} */
  export let size = undefined;

  /** @type {(id: RowAction["id"]) => string} */
  export let text;

  import { createEventDispatcher } from "svelte";
  import Button from "../Button/Button.svelte";
  import BuiltinCheckmark from "../icons/Checkmark.svelte";
  import BuiltinClose from "../icons/Close.svelte";
  import BuiltinEdit from "../icons/Edit.svelte";
  import BuiltinUndo from "../icons/Undo.svelte";
  import { getIconContext } from "../utils/icon-context.js";

  const {
    Checkmark = BuiltinCheckmark,
    Close = BuiltinClose,
    Edit = BuiltinEdit,
    Undo = BuiltinUndo,
  } = getIconContext();
  const dispatch = createEventDispatcher();

  /** @typedef {{ action: "open" | "keep" | "cancel" | "undo"; id: "editRow" | "keepRowEdit" | "cancelRowEdit" | "undoRowEdit"; icon: any }} RowAction */

  /** @type {RowAction[]} */
  const OPEN = [
    { action: "keep", id: "keepRowEdit", icon: Checkmark },
    { action: "cancel", id: "cancelRowEdit", icon: Close },
  ];
  /** @type {RowAction[]} */
  const CLOSED = [
    { action: "undo", id: "undoRowEdit", icon: Undo },
    { action: "open", id: "editRow", icon: Edit },
  ];

  $: actions = open
    ? OPEN
    : CLOSED.filter(({ action }) => changed || action !== "undo");
</script>

<div class:bx--table-column-edit__buttons={true}>
  {#each actions as { action, id, icon } (action)}
    <Button
      kind="ghost"
      {size}
      {icon}
      iconDescription={text(id)}
      tooltipPosition={open ? "top" : "left"}
      tooltipAlignment={open ? "end" : "center"}
      portalTooltip={open ? true : undefined}
      aria-disabled={locked && !open ? "true" : undefined}
      data-edit-action={action}
      on:click={() => dispatch(action)}
    />
  {/each}
</div>
