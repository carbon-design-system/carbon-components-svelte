<script>
  import { downloadFile, FileDownloadItem } from "carbon-components-svelte";
  import Document from "carbon-icons-svelte/lib/Document.svelte";

  // For demo purposes only: stands in for `fetch(url, { headers })` and
  // `response.blob()`.
  function fetchFile() {
    return Promise.resolve(
      new Blob(["Quarterly notes\n"], { type: "text/plain" }),
    );
  }

  async function download() {
    downloadFile(await fetchFile(), "Q3-notes.txt");
  }
</script>

<FileDownloadItem
  icon={Document}
  name="Q3-notes.txt"
  fileSize={16}
  on:click={download}
/>
