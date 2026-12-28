<script>
  /** The heading row of a group in a `DataTable` with `groupBy`. */

  /** @type {import("./data-table-utils.js").RowGroup<any>} */
  export let group;

  /** @type {ReadonlyArray<any>} */
  export let headers = [];

  /**
   * The ids of the headings above each column, by header key.
   * @type {Record<string, string>}
   */
  export let headerIds = {};

  /**
   * The group's totals by header key.
   * @type {Record<string, any>}
   */
  export let totals = {};

  export let collapsible = true;
  export let collapsed = false;
  export let reorderable = false;
  export let hasRowDecorator = false;
  export let hasExpandColumn = false;
  export let hasSelectionColumn = false;

  /** @type {import("./pinned-columns.js").Pins | null} */
  export let pins = null;

  /** @type {Record<string, string> | undefined} */
  export let stackedLabels = undefined;

  /** The name of the checkbox, before the group's own. */
  export let selectLabel = "";

  export let selectableCount = 0;
  export let selectedCount = 0;

  /** Set to `true` to keep the selection as it is. */
  export let selectionLocked = false;

  import { createEventDispatcher } from "svelte";
  import InlineCheckbox from "../Checkbox/InlineCheckbox.svelte";
  import BuiltinChevronRight from "../icons/ChevronRight.svelte";
  import { getIconContext } from "../utils/icon-context.js";
  import { pinOfHeading } from "./pinned-columns.js";

  const { ChevronRight = BuiltinChevronRight } = getIconContext();
  const dispatch = createEventDispatcher();

  const OWN_CLICK =
    "a, button, input, label, select, textarea, .bx--table-column-checkbox";

  /** @type {(event: MouseEvent) => void} */
  function handleClick({ target }) {
    if (!collapsible || !(target instanceof Element)) return;
    if (!target.closest(OWN_CLICK)) dispatch("toggle");
  }

  $: firstTotal = headers.findIndex((header) => header.key in totals);
  $: pinnedCount = headers.filter(
    (header) => header.columnPinned === "start",
  ).length;
  // The heading spans the columns before the first total, or those pinned to
  // the start.
  $: span = Math.max(
    1,
    Math.min(
      firstTotal === -1 ? headers.length : firstTotal,
      pinnedCount || headers.length,
    ),
  );
  $: headingPin = pinOfHeading(pins, headers.slice(0, span));
  $: startPinned = pinnedCount > 0;
  $: isMixed = selectedCount > 0 && selectedCount < selectableCount;
</script>

<tr
  class:bx--table-row-group={true}
  class:bx--table-row-group--collapsible={collapsible}
  on:click={handleClick}
>
  {#if reorderable}
    <td
      class:bx--table-cell={true}
      class:bx--table-reorder={true}
      class:bx--table-column--pinned-start={startPinned}
      style={pins?.leading["#reorder"]}
    ></td>
  {/if}
  {#if hasRowDecorator}
    <td
      class:bx--table-cell={true}
      class:bx--table-column-decorator={true}
      class:bx--table-column--pinned-start={startPinned}
      style={pins?.leading["#decorator"]}
    ></td>
  {/if}
  {#if hasExpandColumn}
    <td
      class:bx--table-expand={true}
      class:bx--table-cell={true}
      class:bx--table-column--pinned-start={startPinned}
      style={pins?.leading["#expand"]}
      data-previous-value={collapsible && !collapsed ? "collapsed" : undefined}
    >
      {#if collapsible}
        <button
          type="button"
          class:bx--table-expand__button={true}
          aria-labelledby={group.id}
          aria-expanded={!collapsed}
          on:click={() => dispatch("toggle")}
        >
          <ChevronRight aria-hidden="true" class="bx--table-expand__svg" />
        </button>
      {/if}
    </td>
  {/if}
  {#if hasSelectionColumn}
    <td
      class:bx--table-cell={true}
      class:bx--table-column-checkbox={true}
      class:bx--table-column--pinned-start={startPinned}
      style={pins?.leading["#selection"]}
    >
      {#if selectableCount > 0}
        <InlineCheckbox
          id="{group.id}-select"
          aria-label={selectLabel}
          aria-labelledby="{group.id}-select {group.id}"
          checked={selectedCount === selectableCount}
          indeterminate={isMixed}
          aria-disabled={selectionLocked ? "true" : undefined}
          on:click={(event) => {
            if (selectionLocked) event.preventDefault();
          }}
          on:change={(event) => {
            const input = /** @type {HTMLInputElement} */ (event.target);
            // As for select all, a partly selected group clears.
            if (isMixed) input.checked = false;
            dispatch("select", { selected: input.checked });
          }}
        />
      {/if}
    </td>
  {/if}
  <th
    id={group.id}
    colspan={span}
    class={headingPin?.class}
    style={headingPin?.style}
    class:bx--table-cell={true}
    class:bx--table-row-group__heading={true}
  >
    <div class:bx--table-row-group__label={true}>
      <slot name="heading" />
    </div>
  </th>
  {#each headers.slice(span) as header (header.key)}
    <td
      class={[
        header.kind === "number"
          ? "bx--table-column--number"
          : header.columnAlign &&
            `bx--table-column--align-${header.columnAlign}`,
        pins?.columns[header.key]?.class,
      ]
        .filter(Boolean)
        .join(" ") || undefined}
      style={pins?.columns[header.key]?.style}
      class:bx--table-cell={true}
      class:bx--table-column-menu={header.empty && header.columnMenu}
      data-stacked-label={header.key in totals
        ? stackedLabels?.[header.key]
        : undefined}
      headers={header.empty
        ? undefined
        : `${headerIds[header.key]} ${group.id}`}
    >
      {#if header.key in totals}
        <slot name="cell" {header} value={totals[header.key]} />
      {/if}
    </td>
  {/each}
</tr>
