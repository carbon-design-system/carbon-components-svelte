<script>
  /** Internal. The name of a tab in the list of all tabs. */

  /** @type {{ text: string; secondaryLabel?: string; unsaved?: boolean; pinned?: boolean }} */
  export let tab;

  /** @type {string} */
  export let unsavedText;

  /** @type {string} */
  export let pinnedText;
</script>

<span class:bx--tabs__list-item={true}
  ><span class:bx--tabs__list-name={true}>{tab.text}</span
  >{#if tab.secondaryLabel}{" "}<span class:bx--tabs__list-secondary={true}
      >{tab.secondaryLabel}</span
    >{/if}{#if tab.pinned}<span class:bx--visually-hidden={true}
      >, {pinnedText}</span
    >{/if}{#if tab.unsaved}<span class:bx--visually-hidden={true}
      >, {unsavedText}</span
    >{/if}</span
>
