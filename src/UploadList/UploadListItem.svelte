<script>
  /**
   * @event {null} retry
   * @event {null} cancel
   */

  /** @type {import("../FileUploader/upload-tasks.js").UploadTask} */
  export let task;

  /** @type {string | undefined} */
  export let text = "";

  export let retryLabel = "";

  export let cancelLabel = "";

  export let completeText = "";

  import { createEventDispatcher } from "svelte";
  import Button from "../Button/Button.svelte";
  import BuiltinCheckmarkFilled from "../icons/CheckmarkFilled.svelte";
  import BuiltinClose from "../icons/Close.svelte";
  import BuiltinRestart from "../icons/Restart.svelte";
  import BuiltinWarningFilled from "../icons/WarningFilled.svelte";
  import { clampMiddle } from "../utils/clamp-middle.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { overflowTitle } from "../utils/overflow-title.js";

  const {
    CheckmarkFilled = BuiltinCheckmarkFilled,
    Close = BuiltinClose,
    Restart = BuiltinRestart,
    WarningFilled = BuiltinWarningFilled,
  } = getIconContext();

  const dispatch = createEventDispatcher();

  $: failed = task.status === "error";
  $: moves = task.status === "uploading" || task.status === "paused";
</script>

<li class:bx--upload-list__item={true}>
  <span class:bx--upload-list__icon={true}>
    <slot name="icon" />
  </span>
  <div class:bx--upload-list__text={true}>
    <span
      dir="auto"
      use:overflowTitle
      use:clampMiddle
      class:bx--upload-list__name={true}>{task.file.name}</span
    >
    <span
      class:bx--upload-list__detail={true}
      class:bx--upload-list__detail--error={failed}
    >
      {#if failed}
        <WarningFilled size={14} class="bx--upload-list__error-icon" />
      {/if}
      <bdi>{text}</bdi>
    </span>
  </div>
  {#if retryLabel}
    <Button
      kind="ghost"
      size="small"
      class="bx--upload-list__retry"
      icon={Restart}
      iconDescription={retryLabel}
      tooltipAlign="left"
      on:click={() => dispatch("retry")}
    />
  {/if}
  {#if cancelLabel}
    <Button
      kind="ghost"
      size="small"
      class="bx--upload-list__cancel"
      icon={Close}
      iconDescription={cancelLabel}
      tooltipAlign="left"
      on:click={() => dispatch("cancel")}
    />
  {/if}
  {#if completeText}
    <CheckmarkFilled
      class="bx--upload-list__complete-icon"
      aria-label={completeText}
      title={completeText}
    />
  {/if}
  {#if moves && task.progress !== undefined}
    <span
      class:bx--upload-list__progress={true}
      style:inline-size="{task.progress * 100}%"
    ></span>
  {/if}
</li>
