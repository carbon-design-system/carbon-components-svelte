<script>
  /**
   * @restProps {svg}
   * @event {{ values: ReadonlyArray<number | null> }} update Fires once per animation frame in which samples were appended after mount, with the values now shown.
   */

  /**
   * Specify the latest sample. Every change appends it. Call `push` instead
   * to append a sample that may equal the last one, or many at once.
   * @type {number | null | undefined}
   */
  export let value = undefined;

  /**
   * Specify the samples to start from. Only the last `capacity` are kept.
   * @type {ReadonlyArray<number | null | undefined>}
   */
  export let seed = [];

  /** Specify how many samples to keep. Older ones fall off the left. */
  export let capacity = 60;

  /**
   * Set to `true` to hold new samples without drawing them. They are
   * drawn, all at once, when set back to `false`.
   */
  export let paused = false;

  /**
   * Accessible name for the chart. Leave empty to mark it as decorative.
   */
  export let label = "";

  /**
   * Obtain a reference to the SVG element
   * @type {null | SVGSVGElement}
   */
  export let ref = null;

  import { createEventDispatcher, onMount } from "svelte";
  import Sparkline from "../Sparkline/Sparkline.svelte";
  import { createSampleWindow } from "../utils/sample-window.js";
  import { normalizeSparklineValues } from "../utils/sparkline.js";

  const dispatch = createEventDispatcher();

  /** @type {Array<number | null>} */
  let values = normalizeSparklineValues(seed).slice(-capacity);
  const samples = createSampleWindow({
    capacity: () => capacity,
    onFlush: (batch) => {
      const next = values.concat(batch);
      values =
        next.length > capacity ? next.slice(next.length - capacity) : next;
      dispatch("update", { values });
    },
  });

  /**
   * Append a sample, or an array of them. Many in one frame draw once, and
   * nothing draws in a hidden tab.
   *
   * @param {number | null | undefined | ReadonlyArray<number | null | undefined>} next
   * @returns {void}
   */
  export function push(next) {
    samples.push(
      (Array.isArray(next) ? next : [next]).map((sample) =>
        typeof sample === "number" && Number.isFinite(sample) ? sample : null,
      ),
    );
  }

  $: if (value !== undefined) push(value);
  $: samples.pause(paused);
  $: if (values.length > capacity) values = values.slice(-capacity);

  onMount(() => samples.mount());
</script>

<Sparkline {values} {label} bind:ref {...$$restProps} />
