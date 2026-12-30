<script>
  /**
   * @event {{ index: number }} hover Fires when the pointer or a key moves to another block, and with `-1` when it leaves.
   * @event {{ index: number; originalEvent: Event }} select Fires when a block is activated by click, Enter or Space. Requires `selectable`.
   * @event {{ width: number; height: number }} resize Fires with the width of the plot, and with the height a fullscreen chart leaves for it, or 0.
   * @event {{ key: string | number; isolate: boolean }} toggle Fires when a name in the legend is pressed.
   */

  /**
   * @extendProps {"./ChartFrame.svelte"} ChartFrameProps
   */

  /**
   * What the chart draws, in the order of the keys. `path` has the names of
   * the blocks around it, from the outside in. A block without a color is the
   * whole, or a step back up to it.
   * @type {ReadonlyArray<import("./blocks.js").ChartBlock>}
   */
  export let blocks = [];

  /**
   * Names above the blocks, which start 40 pixels down to leave them room.
   * @type {ReadonlyArray<import("./blocks.js").ChartBlockHead>}
   */
  export let heads = [];

  export let title = "";

  /** @type {"chart" | "table"} */
  export let view = "chart";

  export let width = 640;

  export let height = 0;

  /** Set to `true` to write the value below the name, not after it. */
  export let stacked = false;

  export let selectable = false;

  /**
   * The id of the selected block.
   * @type {string | null}
   */
  export let selected = null;

  export let selectedLabel = "selected";

  /** Set to `true` to move the blocks to their new place. */
  export let transition = false;

  export let error = false;

  export let empty = false;

  export let errorText = "Could not load this chart";

  export let emptyText = "No data";

  /**
   * How wide a text in a block is, once the chart can measure it.
   * @type {import("../utils/label-measure.js").LabelMeasure | undefined}
   */
  export let widthOf = undefined;

  /** @type {null | HTMLElement} */
  export let ref = null;

  import { createEventDispatcher, onMount } from "svelte";
  import { afterFirstPaint } from "../utils/after-first-paint.js";
  import { dropRepeats, fitText } from "../utils/fit-text.js";
  import { measureLabels } from "../utils/label-measure.js";
  import { pointerTip } from "../utils/pointer-tip.js";
  import ChartFrame from "./ChartFrame.svelte";
  import { labelWidth } from "./label-layout.js";

  const dispatch = createEventDispatcher();

  const PADDING = 8;
  /** Less than at the start, as letters end sooner than their box. */
  const PADDING_END = 6;
  /** A share that stands alone is short, and is left out sooner than cut. */
  const PADDING_END_SHORT = 4;
  /** The middle of the first line, from the top. */
  const FIRST_LINE = 12;
  const LINE = 18;
  /** Between a name and the value after it. */
  const GAP = 12;
  /** A block lower than this has no room for a line of text. */
  const LEAST = 18;

  /** Index of the block under the pointer or the keys, or -1. */
  let active = -1;
  /**
   * Where the pointer is, or `null` for the keys.
   * @type {ReturnType<typeof pointerTip> | null}
   */
  let pointer = null;
  let settled = false;

  onMount(() =>
    afterFirstPaint(() => {
      settled = true;
    }),
  );

  // A block can go while the pointer is on it.
  $: if (active >= blocks.length) active = -1;
  $: hovered = blocks[active];
  $: texts = dropRepeats(
    blocks.map((block) => textOf(block, stacked, widthOf)),
    blocks.map((block) => block.label ?? block.name),
  );
  $: headTexts = dropRepeats(
    placeHeads(heads, widthOf),
    heads.map((head) => head.name),
  );
  $: chosen = selectable
    ? blocks.find((block) => block.id === selected)
    : undefined;
  $: outlines = [
    ...(chosen ? [{ block: chosen, isChosen: true }] : []),
    ...(hovered && hovered !== chosen
      ? [{ block: hovered, isChosen: false }]
      : []),
  ];
  $: stops = blocks.map((block) =>
    [
      `${block.name}: ${[block.value, block.share].filter(Boolean).join(", ")}`,
      ...block.path,
      ...(block === chosen ? [selectedLabel] : []),
    ].join(", "),
  );
  $: tip = hovered && {
    ...(pointer ?? middleOf(hovered, width)),
    title: hovered.path.join(" \u203a "),
    rows: [
      {
        label: hovered.name,
        value: hovered.share
          ? `${hovered.value} (${hovered.share})`
          : hovered.value,
        color: hovered.color,
      },
    ],
  };

  /**
   * @param {import("./blocks.js").ChartBlock} block
   * @param {number} across
   * @returns {ReturnType<typeof pointerTip>}
   */
  function middleOf(block, across) {
    const middle = block.y + block.height / 2;
    return { x: (block.x + block.width / 2) / across, y: [middle, middle] };
  }

  /**
   * @param {import("./blocks.js").ChartBlock} block
   * @param {boolean} below
   * @param {typeof widthOf} measure
   */
  function textOf(block, below, measure) {
    if (block.height < LEAST) return { name: "", value: "" };
    const text = fitText(
      block.label ?? block.name,
      block.text,
      block.width - PADDING - (block.label ? PADDING_END_SHORT : PADDING_END),
      below,
      measure,
    );
    return below && block.height < FIRST_LINE + LINE + PADDING
      ? { ...text, value: "" }
      : text;
  }

  /**
   * The last column has nothing after it, so its name can end where it does and
   * take the room that the one before leaves.
   * @param {typeof heads} all
   * @param {typeof widthOf} measure
   */
  function placeHeads(all, measure) {
    const placed = all.map(({ name, value, x, width: room }) => ({
      ...fitText(name, value, room, true, measure),
      x,
      isEnd: false,
    }));
    const last = all[all.length - 1];
    const before = all[all.length - 2];
    const text = placed[placed.length - 1];
    if (!before || (text.name === last.name && text.value)) return placed;
    const { name, value, x } = placed[placed.length - 2];
    const size = measure ?? labelWidth;
    const end = last.x + last.width;
    const room = end - x - Math.max(size(name), size(value)) - PADDING;
    const wider = fitText(last.name, last.value, room, true, measure);
    if (room > last.width && wider.name)
      placed[placed.length - 1] = { ...wider, x: end, isEnd: true };
    return placed;
  }

  /** @param {number} index */
  function setActive(index) {
    if (index === active) return;
    active = index;
    dispatch("hover", { index });
  }

  /**
   * @param {number} index
   * @param {Event} originalEvent
   */
  function select(index, originalEvent) {
    if (selectable) dispatch("select", { index, originalEvent });
  }
</script>

<ChartFrame
  bind:ref
  bind:view
  {title}
  {width}
  {height}
  {stops}
  {active}
  tip={tip ?? null}
  {error}
  {empty}
  {...$$restProps}
  on:resize
  on:toggle
  on:step={({ detail: { index } }) => {
    pointer = null;
    setActive(index);
  }}
  on:select={({ detail: { index, originalEvent } }) =>
    select(index, originalEvent)}
>
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <g
    class:bx--viz-blocks={true}
    class:bx--viz-blocks--selectable={selectable}
    class:bx--viz-blocks--transition={transition && settled}
    on:mousemove={(event) => (pointer = pointerTip(event))}
  >
    <text
      class:bx--viz-block__text={true}
      use:measureLabels={(measure) => (widthOf = measure)}
    />
    {#each heads as { key }, index (key)}
      {@const text = headTexts[index]}
      {@const x = text.x}
      {#if text.name}
        <text
          class:bx--viz-blocks__head={true}
          {x}
          y="8"
          dy="0.32em"
          text-anchor={text.isEnd ? "end" : undefined}
          ><tspan class:bx--viz-block__name={true}>{text.name}</tspan
          >{#if text.value}<tspan class:bx--viz-block__value={true} {x} dy="16"
              >{text.value}</tspan
            >{/if}</text
        >
      {/if}
    {/each}
    {#each blocks as block, index (block.id)}
      {@const text = texts[index]}
      {@const middle = Math.min(
        block.height / 2,
        stacked ? FIRST_LINE : Number.POSITIVE_INFINITY,
      )}
      <!-- svelte-ignore a11y-click-events-have-key-events -->
      <!-- svelte-ignore a11y-no-static-element-interactions -->
      <g
        class:bx--viz-block={true}
        class:bx--viz-block--whole={!block.color}
        style:--bx-viz-color={block.color}
        style:--bx-viz-on={block.on}
        transform="translate({block.x} {block.y})"
        on:mouseenter={() => setActive(index)}
        on:mouseleave={() => setActive(-1)}
        on:click={(event) => select(index, event)}
      >
        <rect
          class:bx--viz-block__area={true}
          width={block.width}
          height={block.height}
        />
        {#if text.name}
          <text
            class:bx--viz-block__text={true}
            x={PADDING}
            y={middle}
            dy="0.32em"
            ><tspan class:bx--viz-block__name={true}>{text.name}</tspan
            >{#if text.value}<tspan
                class:bx--viz-block__value={true}
                x={stacked ? PADDING : undefined}
                dx={stacked ? undefined : GAP}
                dy={stacked ? LINE : undefined}>{text.value}</tspan
              >{/if}</text
          >
        {/if}
      </g>
    {/each}
    <!-- Last, so no other block covers the line. -->
    {#each outlines as { block, isChosen } (isChosen)}
      {@const line = isChosen ? 2 : 1}
      <g
        class:bx--viz-block-outline={true}
        class:bx--viz-block-outline--selected={isChosen}
      >
        {#each [{ inset: line / 2, isInner: false }, { inset: line + 0.5, isInner: true }] as { inset, isInner } (isInner)}
          <rect
            class:bx--viz-block-outline__line={true}
            class:bx--viz-block-outline__line--inner={isInner}
            x={block.x + inset}
            y={block.y + inset}
            width={Math.max(0, block.width - 2 * inset)}
            height={Math.max(0, block.height - 2 * inset)}
          />
        {/each}
      </g>
    {/each}
  </g>
  <svelte:fragment slot="above"><slot name="above" /></svelte:fragment>
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartFrame>
