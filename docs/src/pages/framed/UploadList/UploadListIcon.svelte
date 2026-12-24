<script>
  import { createUploadTasks, UploadList } from "carbon-components-svelte";
  import Document from "carbon-icons-svelte/lib/Document.svelte";
  import DocumentPdf from "carbon-icons-svelte/lib/DocumentPdf.svelte";
  import Image from "carbon-icons-svelte/lib/Image.svelte";
  import Video from "carbon-icons-svelte/lib/Video.svelte";

  const icons = { pdf: DocumentPdf, png: Image, mp4: Video };

  function iconOf(file) {
    return icons[file.name.split(".").pop()] ?? Document;
  }

  const uploads = createUploadTasks((_file, { progress }) => {
    progress(0.4);
    return new Promise(() => {});
  });

  uploads.add([
    new File(["x".repeat(184_000)], "invoice-0934.pdf"),
    new File(["x".repeat(46_000)], "rack-layout-hall-3.png"),
    new File(["x".repeat(412_000)], "walkthrough-dallas.mp4"),
    new File(["x".repeat(4200)], "contacts.csv"),
  ]);
</script>

<UploadList
  tasks={$uploads}
  on:cancel={({ detail }) => uploads.remove(detail.file)}
  on:pause={() => uploads.pause()}
  on:resume={() => uploads.resume()}
>
  <svelte:component this={iconOf(task.file)} slot="icon" let:task size={20} />
</UploadList>
