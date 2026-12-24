<script lang="ts">
  import FileUploader from "carbon-components-svelte/FileUploader/FileUploader.svelte";
  import {
    createUploadTasks,
    uploadTaskProps,
  } from "carbon-components-svelte/FileUploader/upload-tasks.js";
  import type { UploadFile } from "carbon-components-svelte/FileUploader/upload-tasks.js";

  export let upload: UploadFile;
  export let files: ReadonlyArray<File> = [];

  const uploads = createUploadTasks(upload);
  $: uploads.sync(files);
</script>

<FileUploader multiple bind:files {...uploadTaskProps($uploads)} />
<button type="button" on:click={() => uploads.retry()}>Try again</button>
