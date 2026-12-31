<script>
  /**
   * The rows of a `HeaderSwitcher` with `items`: all of them, or the ones in
   * view.
   */

  /**
   * Specify the id of the `listbox`
   * @type {string}
   */
  export let id;

  /** @type {import("../ListBox/menu-groups.js").GroupRun<any>[]} */
  export let runs = [];

  /** @type {import("../ListBox/menu-groups.js").GroupRows<any> | null} */
  export let groupRows = null;

  /** @type {any} */
  export let selectedId = undefined;

  /** @type {string | null} */
  export let highlightedId = null;

  /** @type {import("../utils/match-words.js").ItemSearchResult<any> | null} */
  export let found = null;

  /**
   * Specify how many options there are, when `runs` holds only some
   * @type {number | undefined}
   */
  export let count = undefined;

  /** @type {(event: MouseEvent, item: any) => void} */
  export let onClick;

  import ListBoxMatch from "../ListBox/ListBoxMatch.svelte";
  import ListBoxMenuGroup from "../ListBox/ListBoxMenuGroup.svelte";
  import { isGroupHeader } from "../ListBox/menu-groups.js";
  import { foundIndices } from "../ListBox/menu-search.js";
  import BuiltinCheckmark from "../icons/Checkmark.svelte";
  import { getIconContext } from "../utils/icon-context.js";
  import { overflowTitle } from "../utils/overflow-title.js";

  const { Checkmark = BuiltinCheckmark } = getIconContext();
</script>

{#each runs as run (run.key)}
  <ListBoxMenuGroup
    labelledBy={run.groupIndex > -1
      ? `${id}-group-${run.groupIndex}`
      : undefined}
  >
    {#each run.rows as row, i (row.id)}
      {@const index = run.start + i}
      {#if isGroupHeader(row)}
        <div
          role="presentation"
          aria-hidden="true"
          data-virtual-index={index}
          class:bx--header-switcher__group={true}
          class:bx--header-switcher__group--first={index === 0}
          on:mousedown|preventDefault
        >
          {row.group}
        </div>
      {:else}
        {@const current = row.item.id === selectedId}
        <svelte:element
          this={row.item.href ? "a" : "div"}
          id="{id}-{row.id}"
          href={row.item.href || undefined}
          role="option"
          tabindex="-1"
          aria-selected={current ? "true" : "false"}
          aria-setsize={count}
          aria-posinset={count === undefined
            ? undefined
            : (groupRows ? groupRows.itemIndexByRow[index] : index) + 1}
          data-virtual-index={index}
          class:bx--header-switcher__item={true}
          class:bx--header-switcher__item--current={current}
          class:bx--header-switcher__item--highlighted={row.id ===
            highlightedId}
          on:mousedown|preventDefault
          on:click={(/** @type {MouseEvent} */ event) =>
            onClick(event, row.item)}
        >
          <span class:bx--header-switcher__item-text={true}>
            <span
              use:overflowTitle={{ lazy: true }}
              class:bx--header-switcher__item-name={true}
              ><bdi
                ><ListBoxMatch
                  text={row.item.text}
                  indices={foundIndices(found, row.item)}
                /></bdi
              ></span
            >
            {#if row.item.description}
              <span
                use:overflowTitle={{ lazy: true }}
                class:bx--header-switcher__item-description={true}
                ><bdi>{row.item.description}</bdi></span
              >
            {/if}
          </span>
          {#if current}
            <Checkmark />
          {/if}
        </svelte:element>
      {/if}
    {/each}
  </ListBoxMenuGroup>
{/each}
