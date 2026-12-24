<script>
  import { FileField } from "carbon-components-svelte";

  let uploads = [];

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
          reject(new Error("The connection was lost."));
        } else {
          resolve(file);
        }
      }, 400);
      signal.addEventListener("abort", () => clearInterval(timer));
    });
  }

  $: done = uploads.filter((task) => task.status === "complete").length;
</script>

<FileField
  multiple
  maxFiles={5}
  preventDuplicate
  labelText="Attachments"
  helperText="Up to 5 files. One with &quot;fail&quot; in its name fails."
  {upload}
  bind:uploads
/>

{#if uploads.length > 0}
  <p>{done} of {uploads.length} uploaded</p>
{/if}
