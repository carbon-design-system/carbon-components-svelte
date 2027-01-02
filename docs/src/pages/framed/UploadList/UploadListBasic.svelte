<script>
  import {
    Button,
    createUploadTasks,
    Stack,
    UploadList,
  } from "carbon-components-svelte";
  import { onMount } from "svelte";

  const names = [
    "site-photos-frankfurt.zip",
    "invoice-0934.pdf",
    "rack-layout-hall-3.png",
    "walkthrough-dallas.mp4",
    "price-list-2027.xlsx",
    "contacts.csv",
  ];

  // In an app, this is your request.
  function upload(file, { signal, progress }) {
    return new Promise((resolve, reject) => {
      let sent = 0;
      const timer = setInterval(
        () => {
          sent += 0.1;
          progress(sent);
          if (sent < 1) return;
          clearInterval(timer);
          if (file.name.startsWith("invoice")) {
            reject(new Error("The connection broke off."));
          } else {
            resolve(file);
          }
        },
        100 + file.size / 200,
      );
      signal.addEventListener("abort", () => clearInterval(timer));
    });
  }

  const uploads = createUploadTasks(upload);

  // Stops what still runs when this leaves the page.
  onMount(() => () => uploads.remove());

  function addFiles() {
    uploads.add(
      Array.from({ length: 18 }, (_, index) => {
        const name = names[index % names.length];
        return new File(["x".repeat(20_000 + index * 5000)], name);
      }),
    );
  }
</script>

<Stack gap={5}>
  <Button on:click={addFiles}>Upload 18 files</Button>

  <UploadList
    tasks={$uploads}
    on:retry={({ detail }) => uploads.retry(detail.file)}
    on:cancel={({ detail }) => uploads.remove(detail.file)}
    on:pause={() => uploads.pause()}
    on:resume={() => uploads.resume()}
  />
</Stack>
