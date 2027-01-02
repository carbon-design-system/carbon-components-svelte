<script>
  /**
   * Internal. All tabs of a `Tabs` with `overflow="list"`, in a list to
   * search in.
   * @event {{ selectedId: string }} select
   * @slot {{ close: () => void }} footer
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

  /** `$$slots` is always set for a slot that is passed on. */
  export let hasFooter = false;

  import Dropdown from "../Dropdown/Dropdown.svelte";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { matchWords } from "../utils/match-words.js";
  import TabsListItem from "./TabsListItem.svelte";
  import TabsListMarks from "./TabsListMarks.svelte";

  const localeContext = getLocaleContext();

  let open = false;

  /** @param {{ text: string; secondaryLabel?: string }} tab */
  const nameOf = (tab) => `${tab.text} ${tab.secondaryLabel ?? ""}`;

  /** @type {import("../utils/match-words.js").ItemSearch<any>} */
  const search = (items, query) =>
    matchWords(items, query, { itemToString: nameOf });

  // The field shows how many there are, not the selected one, which the row
  // of tabs shows.
  /**
   * @param {number} count
   * @param {string | undefined} locale
   */
  function showCount(count, locale) {
    return () => count.toLocaleString(locale);
  }

  // The Dropdown returns the focus from its footer to the field.
  function close() {
    open = false;
  }

  $: itemToString = showCount(tabs.length, $localeContext.locale);
  $: dropdownProps = {
    type: /** @type {const} */ ("inline"),
    align: /** @type {const} */ ("end"),
    hideLabel: true,
    labelText: "All tabs",
    searchLabelText: "Find a tab",
    search,
    size,
    ...listProps,
    items: tabs,
    selectedId,
    itemToString,
  };
</script>

{#if hasFooter}
  <Dropdown bind:open {...dropdownProps} on:select let:item>
    <TabsListItem tab={item} {unsavedText} {pinnedText} />
    <TabsListMarks slot="iconEnd" let:item let:selected tab={item} {selected} />
    <svelte:fragment slot="footer">
      <slot name="footer" {close} />
    </svelte:fragment>
  </Dropdown>
{:else}
  <Dropdown {...dropdownProps} on:select let:item>
    <TabsListItem tab={item} {unsavedText} {pinnedText} />
    <TabsListMarks slot="iconEnd" let:item let:selected tab={item} {selected} />
  </Dropdown>
{/if}
