<script>
  import {
    Button,
    createUploadTasks,
    UploadList,
  } from "carbon-components-svelte";

  const NAMES = [
    "site-photos-frankfurt.zip",
    "invoice-0934.pdf",
    "rack-layout-hall-3.png",
    "insurance-certificate.pdf",
    "walkthrough-dallas.mp4",
    "service-agreement-2027-rheinwerk-logistik-gmbh-signed-2.pdf",
    "price-list-2027.xlsx",
    "contacts.csv",
  ];
  const query = new URLSearchParams(location.search);
  const count = Number(query.get("count") ?? 24);
  const dock = query.has("dock");
  const files = Array.from({ length: count }, (_, index) => {
    const name = NAMES[index % NAMES.length];
    return new File(
      ["x".repeat(20_000 + index * 9000)],
      index < NAMES.length ? name : `${index}-${name}`,
    );
  });

  // A few end each way; the rest stay on the way.
  const uploads = createUploadTasks((file, { progress }) => {
    if (query.has("done") || file.name.startsWith("price"))
      return Promise.resolve();
    if (file.name === "invoice-0934.pdf")
      return Promise.reject(new Error("The connection broke off."));
    if (file.name === "insurance-certificate.pdf") {
      const error = new Error(
        "It has a password. Take it off, then add the file again.",
      );
      return Promise.reject(Object.assign(error, { retry: false }));
    }
    progress(file.name.startsWith("site") ? 0.62 : 0.2);
    return new Promise(() => {});
  });
  uploads.add(files);
  let open = true;
</script>

<main style="padding: 1rem">
  <Button on:click={() => uploads.remove()}>Clear</Button>
  <UploadList
    tasks={$uploads}
    {dock}
    bind:open
    on:retry={({ detail }) => uploads.retry(detail.file)}
    on:cancel={({ detail }) => uploads.remove(detail.file)}
    on:pause={() => uploads.pause()}
    on:resume={() => uploads.resume()}
    on:close={() => uploads.remove()}
  />
</main>
