<script>
  /**
   * Internal. The panel below an entry of `LogViewer` that is open.
   */

  export let id = "";

  export let label = "";

  /** Specify what it says instead of a time, for an entry without one */
  export let title = "";

  /** @type {Date | number | string | undefined} */
  export let time = undefined;

  export let timeZone = "UTC";

  /** @type {string | undefined} */
  export let locale = undefined;

  export let closeText = "Close";

  import { createEventDispatcher } from "svelte";
  import Button from "../Button/Button.svelte";
  import BuiltinClose from "../icons/Close.svelte";
  import { getIconContext } from "../utils/icon-context.js";
  import { describeTime } from "./log-time.js";

  const { Close = BuiltinClose } = getIconContext();
  const dispatch = createEventDispatcher();

  $: described = describeTime(time, timeZone, locale);
</script>

<div
  {id}
  role="group"
  aria-label={label || undefined}
  class:bx--log-viewer__details={true}
>
  <div class:bx--log-viewer__details-content={true}>
    <div class:bx--log-viewer__details-header={true}>
      <p class:bx--log-viewer__details-time={true}>
        {#if described}
          <span dir="auto">{described.local}</span>
          {#if described.utc}
            <span dir="auto" class:bx--log-viewer__details-utc={true}
              >{described.utc}</span
            >
          {/if}
        {:else}
          <span dir="auto">{title}</span>
        {/if}
      </p>
      <Button
        kind="ghost"
        size="small"
        icon={Close}
        iconDescription={closeText}
        tooltipPosition="left"
        on:click={() => dispatch("close")}
      />
    </div>
    <slot />
  </div>
</div>
