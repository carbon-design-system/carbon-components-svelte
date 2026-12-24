<script>
  /**
   * The time and delivery status of a ChatMessage.
   * @event {null} retry
   * @slot {{}}
   */

  /** @type {undefined | "sending" | "sent" | "delivered" | "read" | "stopped" | "failed"} */
  export let status = undefined;

  /**
   * Specify the text for each delivery status.
   * @type {(status: "sending" | "sent" | "delivered" | "read" | "stopped" | "failed") => string}
   */
  export let statusText;

  /** Specify the text of the Retry button for a failed message */
  export let retryText = "Retry";

  /** Set to `true` for an answer without a bubble */
  export let plain = false;

  import { createEventDispatcher } from "svelte";
  import BuiltinCheckmark from "../icons/Checkmark.svelte";
  import BuiltinCheckmarkFilled from "../icons/CheckmarkFilled.svelte";
  import BuiltinCheckmarkOutline from "../icons/CheckmarkOutline.svelte";
  import BuiltinCircleDash from "../icons/CircleDash.svelte";
  import BuiltinWarningAltFilled from "../icons/WarningAltFilled.svelte";
  import BuiltinWarningFilled from "../icons/WarningFilled.svelte";
  import { getIconContext } from "../utils/icon-context.js";

  const {
    Checkmark = BuiltinCheckmark,
    CheckmarkFilled = BuiltinCheckmarkFilled,
    CheckmarkOutline = BuiltinCheckmarkOutline,
    CircleDash = BuiltinCircleDash,
    WarningAltFilled = BuiltinWarningAltFilled,
    WarningFilled = BuiltinWarningFilled,
  } = getIconContext();

  const dispatch = createEventDispatcher();

  $: icons = {
    sending: CircleDash,
    sent: Checkmark,
    delivered: CheckmarkOutline,
    read: CheckmarkFilled,
    stopped: undefined,
    // An answer that broke off can still be read, so it isn't an error.
    failed: plain ? WarningAltFilled : WarningFilled,
  };
</script>

<div class:bx--chat-message__meta={true}>
  <slot />
  {#if status}
    <span
      class:bx--chat-message__status={true}
      class:bx--chat-message__status--failed={status === "failed"}
    >
      {#if icons[status]}
        <svelte:component
          this={icons[status]}
          class="bx--chat-message__status-icon"
        />
      {/if}
      <span>
        {statusText(status)}
        {#if status === "failed" || status === "stopped"}
          <button
            type="button"
            class:bx--chat-message__retry={true}
            on:click={() => dispatch("retry")}
          >
            {retryText}
          </button>
        {/if}
      </span>
    </span>
  {/if}
</div>
