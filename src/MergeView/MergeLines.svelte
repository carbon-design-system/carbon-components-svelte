<script>
  /** @type {ReadonlyArray<string>} */
  export let lines;

  /**
   * The number of the first line. Lines that aren't in the result have none.
   * @type {number | undefined}
   */
  export let from = undefined;

  /** The length of the widest number. */
  export let digits = 1;

  /** @type {"added" | "removed" | undefined} */
  export let change = undefined;

  /**
   * The lines that these replace, to mark the words that differ.
   * @type {ReadonlyArray<string> | undefined}
   */
  export let against = undefined;

  /**
   * The tokens of the text that the lines are from, and where they start in it.
   * @type {ReadonlyArray<import("../DiffViewer/diff-rows.js").DiffToken[]>}
   */
  export let tokens = [];
  export let tokensFrom = 0;

  /** Who changed the lines. */
  export let note = "";

  /** @type {(change: "added" | "removed") => string} */
  export let lineDescription = (change) => change;

  /**
   * The text of the button that shows the rest of a long run. Without it, all
   * lines show.
   * @type {undefined | ((count: number, locale?: string) => string)}
   */
  export let moreText = undefined;

  import { tick } from "svelte";
  import { indentOf, toSegments } from "../DiffViewer/diff-rows.js";
  import BuiltinRowExpand from "../icons/RowExpand.svelte";
  import { diffInline } from "../utils/diff-lines.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { titleWhenTruncated } from "../utils/title-when-truncated.js";
  import { isSameLines } from "./merge-texts.js";

  const localeContext = getLocaleContext();
  const { RowExpand = BuiltinRowExpand } = getIconContext();

  /** The next version stands below it, so a long run shows its start. */
  const LONG = 200;
  const START = 100;

  const SIGNS = { added: "+", removed: "−" };

  /** @type {Parameters<typeof readRows>} */
  let source = [[], undefined, [], -1, 0];
  /** @type {Array<{ index: number; indent: number; segments: import("../DiffViewer/diff-rows.js").DiffSegment[] }>} */
  let rows = [];
  /** @type {null | HTMLPreElement} */
  let ref = null;
  let isWhole = false;

  /**
   * @param {ReadonlyArray<string>} lines
   * @param {ReadonlyArray<string> | undefined} against
   * @param {ReadonlyArray<import("../DiffViewer/diff-rows.js").DiffToken[]>} tokens
   * @param {number} tokensFrom
   * @param {number} count
   */
  function readRows(lines, against, tokens, tokensFrom, count) {
    const before = against?.length === lines.length ? against : [];
    return lines.slice(0, count).map((text, i) => {
      const words =
        (before[i] !== undefined && diffInline(before[i], text)?.new) || [];
      return {
        index: i,
        indent: indentOf(text),
        segments: toSegments({ text, words }, tokens[tokensFrom + i]),
      };
    });
  }

  /**
   * A choice moves the numbers of all lines below it, not their text.
   * @param {Parameters<typeof readRows>} next
   */
  function keepRows(...next) {
    const [lines, against = [], ...others] = next;
    const [oldLines, oldAgainst = [], ...oldOthers] = source;
    if (
      others.every((value, i) => value === oldOthers[i]) &&
      isSameLines(lines, oldLines) &&
      isSameLines(against, oldAgainst)
    ) {
      return rows;
    }
    source = next;
    return readRows(...next);
  }

  async function showAll() {
    const line = rows.length;
    isWhole = true;
    await tick();
    // The button is gone, so the focus moves to the first line it showed.
    const target = ref?.querySelectorAll(".bx--code-line")[line];
    if (!(target instanceof HTMLElement)) return;
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }

  $: count = moreText && !isWhole && lines.length > LONG ? START : lines.length;
  $: rows = keepRows(lines, against, tokens, tokensFrom, count);
</script>

<pre
  bind:this={ref}
  dir="ltr"
  class:bx--code-lines={true}
  class:bx--diff-viewer__code={true}
  class:bx--merge-view__marked={note !== ""}><code
    >{#each rows as row, i (row.index)}<span
      class:bx--code-line={true}
      class:bx--code-line--added={change === "added"}
      class:bx--code-line--removed={change === "removed"}
      style:--ccs-code-line-indent={row.indent || undefined}
      data-line={from === undefined || change ? undefined : from + i}
      data-gutter="{String(from === undefined ? '' : from + i).padStart(
        digits,
      )}  {change ? SIGNS[change] : ' '}"
      >{#if change}<span class:bx--visually-hidden={true} dir="auto"
        >{lineDescription(change)}{" "}</span
      >{/if}{#if note && i === 0}<span
        dir="auto"
        class:bx--merge-view__note={true}
        use:titleWhenTruncated>{note}</span
      >{/if}{#each row.segments as segment (segment.start)}{#if segment.type || segment.changed || segment.indent || segment.head}<span
        class={segment.type ? `tok-${segment.type}` : undefined}
        class:bx--code-line__change={segment.changed}
        class:bx--code-line__indent={segment.indent}
        class:bx--code-line__head={segment.head}>{segment.text}</span
      >{:else}{segment.text}{/if}{/each}</span
    >{"\n"}{/each}</code
  ></pre>
{#if moreText && count < lines.length}
  <button type="button" class:bx--diff-viewer__fold={true} on:click={showAll}>
    <RowExpand />
    <span dir="auto"
      >{moreText(lines.length - count, $localeContext.locale)}</span
    >
  </button>
{/if}
