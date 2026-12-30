<script>
  /**
   * Internal. All tabs of a `Tabs` with `overflow="list"`, in a list to
   * search in.
   * @event {{ selectedId: string }} select
   */

  /**
   * @type {ReadonlyArray<{ id: string; text: string; disabled: boolean; secondaryLabel?: string; icon?: any; unsaved?: boolean; pinned?: boolean }>}
   */
  export let tabs = [];

  /** @type {string | undefined} */
  export let selectedId = undefined;

  /** @type {"sm" | "md" | "lg" | "xl" | undefined} */
  export let size = undefined;

  /** @type {string} */
  export let unsavedText;

  /** @type {string} */
  export let pinnedText;

  /** @type {Record<string, any> | undefined} */
  export let listProps = undefined;

  import Dropdown from "../Dropdown/Dropdown.svelte";
  import BuiltinCheckmark from "../icons/Checkmark.svelte";
  import BuiltinPinFilled from "../icons/PinFilled.svelte";
  import { getIconContext } from "../utils/icon-context.js";
  import { matchWords } from "../utils/match-words.js";

  const { Checkmark = BuiltinCheckmark, PinFilled = BuiltinPinFilled } =
    getIconContext();

  /** @param {{ text: string; secondaryLabel?: string }} tab */
  const nameOf = (tab) => `${tab.text} ${tab.secondaryLabel ?? ""}`;

  /** @type {import("../utils/match-words.js").ItemSearch<any>} */
  const search = (items, query) =>
    matchWords(items, query, { itemToString: nameOf });

  // The field shows how many there are, not the selected one, which the row
  // of tabs shows.
  /** @param {number} count */
  function showCount(count) {
    return () => count.toLocaleString();
  }

  $: itemToString = showCount(tabs.length);
</script>

<Dropdown
  type="inline"
  align="end"
  hideLabel
  labelText="All tabs"
  searchLabelText="Find a tab"
  {search}
  {size}
  {...listProps}
  items={tabs}
  {selectedId}
  {itemToString}
  on:select
  let:item
>
  <span class:bx--tabs__list-item={true}
    ><span class:bx--tabs__list-name={true}>{item.text}</span
    >{#if item.secondaryLabel}{" "}<span class:bx--tabs__list-secondary={true}
        >{item.secondaryLabel}</span
      >{/if}{#if item.pinned}<span class:bx--visually-hidden={true}
        >, {pinnedText}</span
      >{/if}{#if item.unsaved}<span class:bx--visually-hidden={true}
        >, {unsavedText}</span
      >{/if}</span
  >
  <svelte:fragment slot="iconEnd" let:item let:selected>
    {#if item.pinned || item.unsaved}
      <span class:bx--tabs__list-marks={true}>
        {#if item.unsaved}
          <span class:bx--tabs__unsaved-dot={true}></span>
        {/if}
        {#if item.pinned}
          <PinFilled size={12} />
        {/if}
      </span>
    {:else if selected}
      <Checkmark />
    {/if}
  </svelte:fragment>
</Dropdown>
