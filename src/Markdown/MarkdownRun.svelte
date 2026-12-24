<script>
  /**
   * Specify the run to draw. Each flag it carries is one element around
   * the text, outermost first: link, strong, em, del, code.
   * @type {import("./markdown.js").MarkdownRun}
   */
  export let run;

  /** Specify the `target` of links */
  export let target = "_blank";

  /**
   * Specify how many of the run's elements are drawn already.
   * @type {number}
   */
  export let depth = 0;

  /**
   * Inline code up to this long, such as a host name, doesn't break at its
   * hyphens. It fits on a line of a chat bubble on a phone.
   */
  const NOWRAP_LENGTH = 28;

  $: nowrap = tag === "code" && run.text.length <= NOWRAP_LENGTH;
  $: chain = [
    run.href && "a",
    run.strong && "strong",
    run.em && "em",
    run.del && "del",
    run.code && "code",
  ].filter(Boolean);
  $: tag = chain[depth];
  $: rel = target === "_blank" ? "noopener noreferrer nofollow" : "nofollow";
</script>

{#if tag === "a"}<a href={run.href} {target} {rel}
    ><svelte:self {run} {target} depth={depth + 1} /></a
  >{:else if tag}<svelte:element
    this={tag}
    data-nowrap={nowrap ? "" : undefined}
    ><svelte:self {run} {target} depth={depth + 1} /></svelte:element
  >{:else}{run.text}{/if}
