<script>
  /**
   * @event {HTMLButtonElement} remove
   * @event {null} retry
   */

  /** What follows the name of a file: its state, its buttons and its progress. */

  /** @type {File} */
  export let file;

  /** @type {undefined | import("../FileUploader/upload-tasks.js").UploadTask} */
  export let task = undefined;

  export let invalid = false;

  export let warn = false;

  export let disabled = false;

  export let readonly = false;

  export let removeLabel = "";

  export let retryLabel = "";

  export let completeText = "";

  import { createEventDispatcher } from "svelte";
  import Loading from "../Loading/Loading.svelte";
  import BuiltinCheckmarkFilled from "../icons/CheckmarkFilled.svelte";
  import BuiltinClose from "../icons/Close.svelte";
  import BuiltinRestart from "../icons/Restart.svelte";
  import BuiltinWarningAltFilled from "../icons/WarningAltFilled.svelte";
  import BuiltinWarningFilled from "../icons/WarningFilled.svelte";
  import { getIconContext } from "../utils/icon-context.js";

  const {
    CheckmarkFilled = BuiltinCheckmarkFilled,
    Close = BuiltinClose,
    Restart = BuiltinRestart,
    WarningAltFilled = BuiltinWarningAltFilled,
    WarningFilled = BuiltinWarningFilled,
  } = getIconContext();

  const dispatch = createEventDispatcher();

  $: uploading = task?.status === "uploading";
  $: percent =
    uploading && task?.progress !== undefined
      ? Math.round(task.progress * 100)
      : undefined;
</script>

{#if invalid}
  <WarningFilled class="bx--file-field__icon bx--file-field__icon--invalid" />
{:else if warn}
  <WarningAltFilled
    class="bx--file-field__icon bx--file-field__icon--warning"
  />
{:else if task?.status === "complete"}
  <CheckmarkFilled
    class="bx--file-field__icon bx--file-field__icon--complete"
    aria-label={completeText}
    title={completeText}
  />
{:else if uploading && percent === undefined}
  <Loading small decorative withOverlay={false} />
{/if}
{#if !readonly}
  {#if task?.status === "error" && task.canRetry}
    <button
      type="button"
      class:bx--file-field__action={true}
      aria-label={retryLabel}
      title={retryLabel}
      {disabled}
      on:click={() => dispatch("retry")}
    >
      <Restart />
    </button>
  {/if}
  <button
    type="button"
    class:bx--file-field__action={true}
    class:bx--file-field__remove={true}
    aria-label={removeLabel}
    title={removeLabel}
    {disabled}
    on:click={(event) => dispatch("remove", event.currentTarget)}
  >
    <Close />
  </button>
{/if}
{#if percent !== undefined}
  <span
    role="progressbar"
    aria-label={file.name}
    aria-valuemin="0"
    aria-valuemax="100"
    aria-valuenow={percent}
    class:bx--file-field__progress={true}
    style:inline-size="{percent}%"
  ></span>
{/if}
