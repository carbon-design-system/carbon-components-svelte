<script>
  /**
   * The name of an option, with the characters a search found in semibold.
   */

  /** Specify the name */
  export let text = "";

  /**
   * Specify the ascending indices of the characters that were found
   * @type {number[]}
   */
  export let indices = [];

  import { highlightSegments } from "../utils/fuzzy-match.js";

  $: segments = highlightSegments(text, indices).map((segment, id) => ({
    ...segment,
    id,
  }));
</script>

{#each segments as segment (segment.id)}{#if segment.match}<strong
      class:bx--list-box__match={true}>{segment.text}</strong
    >{:else}{segment.text}{/if}{/each}
