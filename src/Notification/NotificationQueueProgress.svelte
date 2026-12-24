<script>
  /** Internal. The progress of a job in its toast. */

  /** @type {import("./messages.js").MessageProgress} */
  export let progress;

  /** @type {string | undefined} */
  export let title;

  import ProgressBar from "../ProgressBar/ProgressBar.svelte";
</script>

{#if progress.value !== undefined}
  <div class:bx--notification-queue__progress={true}>
    <ProgressBar
      size="sm"
      hideLabel
      labelText={title}
      value={progress.value}
      max={progress.max}
      helperText={progress.text}
    />
  </div>
{:else if progress.text}
  <div class:bx--notification-queue__progress={true}>
    <div class:bx--progress-bar__helper-text={true}>{progress.text}</div>
  </div>
{/if}
