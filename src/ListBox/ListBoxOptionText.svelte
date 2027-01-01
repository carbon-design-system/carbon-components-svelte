<script>
  /**
   * The name of an option, with what a search found in semibold, and its
   * second line.
   */

  /** Specify the name */
  export let text = "";

  /**
   * Specify the ascending indices of the characters that were found
   * @type {number[]}
   */
  export let indices = [];

  /**
   * Specify the second line
   * @type {string | undefined}
   */
  export let description = undefined;

  /** Set to `true` when the second line says why the option is disabled */
  export let reason = false;

  import { overflowTitle } from "../utils/overflow-title.js";
  import { hasRtlLetters } from "../utils/rtl-letters.js";
  import ListBoxMatch from "./ListBoxMatch.svelte";
</script>

{#if description}
  <span
    class:bx--list-box__option-text={true}
    data-ltr-text={hasRtlLetters(text) ? undefined : ""}
    use:overflowTitle><ListBoxMatch {text} {indices} /></span
  >
  <span
    class:bx--list-box__option-description={true}
    class:bx--list-box__option-description--reason={reason}
    data-ltr-text={hasRtlLetters(description) ? undefined : ""}
    use:overflowTitle>{description}</span
  >
{:else}
  <ListBoxMatch {text} {indices} />
{/if}
