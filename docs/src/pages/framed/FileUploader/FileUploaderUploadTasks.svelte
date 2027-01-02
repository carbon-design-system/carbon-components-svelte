<script>
  import {
    Button,
    createUploadTasks,
    FileUploader,
    uploadTaskProps,
  } from "carbon-components-svelte";
  import { onMount } from "svelte";

  let files = [];

  // In an app, this is your request.
  function upload(file, { signal, progress }) {
    return new Promise((resolve, reject) => {
      let sent = 0;
      const timer = setInterval(() => {
        sent += 0.2;
        progress(sent);
        if (sent < 1) return;
        clearInterval(timer);
        if (file.name.includes("fail")) {
          reject(new Error("The connection was lost"));
        } else {
          resolve(file);
        }
      }, 400);
      signal.addEventListener("abort", () => clearInterval(timer));
    });
  }

  const uploads = createUploadTasks(upload);

  // Stops what still runs when this leaves the page.
  onMount(() => () => uploads.remove());

  $: uploads.sync(files);
  $: done = $uploads.filter((task) => task.status === "complete").length;
  $: failed = $uploads.filter((task) => task.status === "error").length;
</script>

<FileUploader
  multiple
  labelTitle="Upload files"
  labelDescription="A file with &quot;fail&quot; in its name fails."
  buttonLabel="Add files"
  bind:files
  {...uploadTaskProps($uploads)}
/>

{#if files.length > 0}
  <p>{done} of {files.length} uploaded</p>
{/if}
{#if failed > 0}
  <Button size="small" kind="tertiary" on:click={() => uploads.retry()}>
    Try {failed} again
  </Button>
{/if}
