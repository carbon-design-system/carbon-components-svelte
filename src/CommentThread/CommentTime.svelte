<script>
  /**
   * When something was written or happened. Nothing for a date that isn't one.
   */

  /** @type {Date | number | string} */
  export let date;

  /** @type {import("./CommentThread.svelte").CommentThreadTimeContext} */
  export let context = {};

  /** @type {(time: number, context: import("./CommentThread.svelte").CommentThreadTimeContext) => string} */
  export let timeText = commentTime;

  /** @type {((time: string) => string) | undefined} */
  export let editedText = undefined;

  import { getDateTimeFormatter } from "../utils/intl-formatter-cache.js";
  import { toTimestamp } from "../utils/relative-time.js";
  import { commentTime } from "./comment-time.js";

  $: time = toTimestamp(date);
  $: isValid = !Number.isNaN(time);
  $: text = isValid ? timeText(time, context) : "";
  $: title = isValid
    ? getDateTimeFormatter(context.locale, {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: context.timeZone,
      }).format(time)
    : undefined;
</script>

{#if text}
  <time
    dir="auto"
    datetime={new Date(time).toISOString()}
    {title}
    class:bx--comment__time={true}>{editedText ? editedText(text) : text}</time
  >
{/if}
