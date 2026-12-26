<script>
  /**
   * The time and delivery status of a ChatMessage.
   * @event {null} retry
   * @slot {{}}
   */

  /** @type {undefined | "sending" | "sent" | "delivered" | "read" | "failed"} */
  export let status = undefined;

  /**
   * Specify the text for each delivery status.
   * @type {(status: "sending" | "sent" | "delivered" | "read" | "failed") => string}
   */
  export let statusText;

  /** Specify the text of the Retry button for a failed message */
  export let retryText = "Retry";

  import { createEventDispatcher } from "svelte";
  import BuiltinCheckmark from "../icons/Checkmark.svelte";
  import BuiltinCheckmarkFilled from "../icons/CheckmarkFilled.svelte";
  import BuiltinCheckmarkOutline from "../icons/CheckmarkOutline.svelte";
  import BuiltinCircleDash from "../icons/CircleDash.svelte";
  import BuiltinWarningFilled from "../icons/WarningFilled.svelte";
  import { getIconContext } from "../utils/icon-context.js";

  const {
    Checkmark = BuiltinCheckmark,
    CheckmarkFilled = BuiltinCheckmarkFilled,
    CheckmarkOutline = BuiltinCheckmarkOutline,
    CircleDash = BuiltinCircleDash,
    WarningFilled = BuiltinWarningFilled,
  } = getIconContext();

  const dispatch = createEventDispatcher();

  const STATUS_ICONS = {
    sending: CircleDash,
    sent: Checkmark,
    delivered: CheckmarkOutline,
    read: CheckmarkFilled,
    failed: WarningFilled,
  };
</script>

<div class:bx--chat-message__meta={true}>
  <slot />
  {#if status}
    <span
      class:bx--chat-message__status={true}
      class:bx--chat-message__status--failed={status === "failed"}
    >
      <svelte:component
        this={STATUS_ICONS[status]}
        class="bx--chat-message__status-icon"
      />
      {statusText(status)}
      {#if status === "failed"}
        <button
          type="button"
          class:bx--chat-message__retry={true}
          on:click={() => dispatch("retry")}
        >
          {retryText}
        </button>
      {/if}
    </span>
  {/if}
</div>
