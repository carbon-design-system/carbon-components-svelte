<script>
  /**
   * The search field above the options of a menu whose closed field is a
   * button. It keeps the focus while the menu is open.
   */

  /**
   * Set an id for the input element
   * @type {string}
   */
  export let id;

  /** Specify the search */
  export let value = "";

  /**
   * Obtain a reference to the input element.
   * @type {null | HTMLInputElement}
   */
  export let ref = null;

  /**
   * Specify the label and the placeholder
   * @type {string}
   */
  export let labelText;

  /**
   * Specify the label of the button that clears the search
   * @type {string}
   */
  export let clearText;

  /**
   * Specify the id of the `listbox` the search belongs to
   * @type {string}
   */
  export let listId;

  /**
   * Specify the id of the highlighted option
   * @type {string | undefined}
   */
  export let highlightedId = undefined;

  /** Specify the size of the icons */
  export let iconSize = 16;

  import BuiltinClose from "../icons/Close.svelte";
  import BuiltinIconSearch from "../icons/IconSearch.svelte";
  import { getIconContext } from "../utils/icon-context.js";

  const { Close = BuiltinClose, Search: IconSearch = BuiltinIconSearch } =
    getIconContext();
</script>

<div
  class:bx--list-box__search={true}
  class:bx--list-box__search--focused={!highlightedId}
>
  <IconSearch size={iconSize} class="bx--list-box__search-icon" />
  <input
    bind:this={ref}
    bind:value
    type="text"
    role="combobox"
    autocomplete="off"
    {id}
    placeholder={labelText}
    aria-label={labelText}
    aria-expanded="true"
    aria-autocomplete="list"
    aria-controls={listId}
    aria-activedescendant={highlightedId}
    class:bx--list-box__search-input={true}
    on:keydown
  />
  {#if value}
    <button
      type="button"
      tabindex="-1"
      aria-label={clearText}
      class:bx--list-box__search-clear={true}
      on:mousedown|preventDefault
      on:click|stopPropagation={() => {
        value = "";
        ref?.focus();
      }}
    >
      <Close size={iconSize} />
    </button>
  {/if}
</div>
