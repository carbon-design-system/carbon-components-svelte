<script lang="ts">
  import Button from "carbon-components-svelte/Button/Button.svelte";
  import FileUploaderButton from "carbon-components-svelte/FileUploader/FileUploaderButton.svelte";
  import Add from "carbon-icons-svelte/lib/Add.svelte";

  export let component: "button" | "file";
  export let hideTooltip = false;
  export let portalTooltip: boolean | undefined = undefined;
</script>

{#if component === "button"}
  <Button icon={Add} iconDescription="Add" {hideTooltip} {portalTooltip} />
{:else}
  <FileUploaderButton
    labelText=""
    icon={Add}
    iconDescription="Add"
    {hideTooltip}
  />
{/if}
