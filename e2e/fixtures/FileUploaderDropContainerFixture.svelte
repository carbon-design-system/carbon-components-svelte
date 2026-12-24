<script lang="ts">
  import { FileUploaderDropContainer } from "carbon-components-svelte";

  const folders = new URLSearchParams(location.search).has("folders");
  let files: ReadonlyArray<File> = [];
  let rejected: Array<{ file: File; reason: string }> = [];

  const path = (file: File) => file.webkitRelativePath || file.name;
</script>

{#if folders}
  <FileUploaderDropContainer
    multiple
    accept={[".pdf"]}
    labelText="Drop files here or click to upload"
    bind:files
    on:rejected={(event) => (rejected = event.detail)}
  />
  <ul data-testid="files">
    {#each files as file (path(file))}
      <li>{path(file)}</li>
    {/each}
  </ul>
  <ul data-testid="rejected">
    {#each rejected as { file, reason } (path(file))}
      <li>{path(file)}: {reason}</li>
    {/each}
  </ul>
{:else}
  <FileUploaderDropContainer labelText="Drop files here or click to upload" />
{/if}
