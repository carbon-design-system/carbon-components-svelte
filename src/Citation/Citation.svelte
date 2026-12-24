<script>
  /**
   * A sentence, and the numbers of the sources it stands on. Each number
   * opens a card with its source, on hover, on keyboard focus and with a
   * tap, and marks the sentence.
   *
   * @restProps {span}
   * @slot {{}} - The sentence.
   * @slot {{ source: number }} card - What the card of a source shows, such as its title and the words that were read.
   */

  /**
   * Specify the numbers of the sources, in the order to show them.
   * @type {ReadonlyArray<number>}
   */
  export let sources = [];

  /**
   * The number of the source that is open. Set it to mark the sentence
   * without opening a card, such as while the pointer is on that source in a
   * list below the text.
   * @type {number | null}
   * @bindable writable
   */
  export let active = null;

  /**
   * Specify the name of a number and its card. Add the title of the source,
   * so it says more than a number.
   * @type {(source: number) => string}
   */
  export let labelText = (source) => `Source ${source}`;

  import HoverCard from "../HoverCard/HoverCard.svelte";

  /** @type {Record<number, boolean>} */
  let open = {};

  // A model can name the same source twice.
  $: numbers = Array.from(new Set(sources));
  $: marked = active !== null && numbers.includes(active);

  /** @param {number} source */
  function release(source) {
    if (active === source) active = null;
  }
</script>

<!-- A number never starts a line. That takes no space before it, the word
     joiner, and `nowrap` on the parent. -->
<span {...$$restProps} class:bx--citation={true}
  ><span
    class:bx--citation__text={true}
    class:bx--citation__text--marked={marked}><slot /></span
  ><span aria-hidden="true" class:bx--citation__joiner={true}>&#8288;</span
  >{#each numbers as source (source)}<HoverCard
      size="lg"
      openOnTap
      aria-label={labelText(source)}
      bind:open={open[source]}
      on:open={() => {
        active = source;
      }}
      on:close={() => release(source)}
      ><button
        slot="trigger"
        type="button"
        aria-label={labelText(source)}
        class:bx--citation__number={true}
        class:bx--citation__number--active={open[source] || active === source}
        >{source}</button
      ><slot name="card" {source} /></HoverCard
    >{/each}</span
>
