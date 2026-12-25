<script>
  /**
   * @restProps {div}
   */

  /** Specify the text before the change. */
  export let before = "";

  /** Specify the text after the change. */
  export let after = "";

  /**
   * Set to `true` to show the text before the change above the new one.
   * @bindable writable
   */
  export let showBefore = false;

  /** Specify the caption of the text before the change. */
  export let beforeText = "Before";

  /** Specify the caption of the text after the change. */
  export let afterText = "Now";

  /**
   * Specify the element of each text, such as `"h2"` for a heading.
   * @type {keyof HTMLElementTagNameMap}
   */
  export let tag = "p";

  import { compareTexts } from "../utils/text-change.js";

  $: runs = compareTexts(before, after);
</script>

<div class:bx--text-change={true} {...$$restProps}>
  {#if showBefore}
    <div class:bx--text-change__before={true}>
      <div class:bx--text-change__caption={true}>{beforeText}</div>
      <svelte:element this={tag} class="bx--text-change__text"
        >{#each runs.before as run (run.start)}{#if run.changed}<del
              class:bx--text-change__words={true}
              class:bx--text-change__words--removed={true}>{run.text}</del
            >{:else}{run.text}{/if}{/each}</svelte:element
      >
    </div>
    <div class:bx--text-change__caption={true}>{afterText}</div>
  {/if}
  <svelte:element this={tag} class="bx--text-change__text"
    >{#each runs.after as run (run.start)}{#if run.changed}<ins
          class:bx--text-change__words={true}
          class:bx--text-change__words--added={true}>{run.text}</ins
        >{:else}{run.text}{/if}{/each}</svelte:element
  >
</div>
