<script lang="ts">
  import {
    Button,
    DataTable,
    fileLimitsText,
    FileUploaderDropContainer,
    formatFileSize,
    TextInput,
  } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  const target = params.has("element") ? "element" : "window";
  const limits = {
    accept: [".pdf", ".docx", ".xlsx"],
    minFileSize: 1,
    maxFileSize: 25_000_000,
    multiple: true,
  };
  const refuse = (name: string, reason: "type" | "size") => ({
    file: new File(["x"], name),
    reason,
  });

  let input: HTMLInputElement | null = null;
  let rejected = params.has("rejected")
    ? [
        refuse("floor-plan-hall-3.dwg", "type"),
        refuse(
          "scan-of-all-contracts-with-rheinwerk-logistik-gmbh-2019-to-2026-with-annexes-a-to-f.pages",
          "type",
        ),
        refuse("notes.txt", "type"),
        refuse("walkthrough.mp4", "type"),
      ]
    : [];
  let rows = [
    { id: "a", name: "invoice-0934.pdf", size: "184 kB" },
    { id: "b", name: "annex-b-data-processing.docx", size: "640 kB" },
    { id: "c", name: "price-list-2027.xlsx", size: "920 kB" },
  ];

  function upload(files: ReadonlyArray<File>) {
    rows = [
      ...files.map((file) => ({
        id: crypto.randomUUID(),
        name: file.webkitRelativePath || file.name,
        size: formatFileSize(file.size),
      })),
      ...rows,
    ];
  }
</script>

<main
  style:display="grid"
  style:padding="2rem"
  style:gap="1.5rem"
  style:grid-template-columns="minmax(0, 1fr)"
>
  <div style:display="flex" style:justify-content="space-between">
    <h1>Contracts</h1>
    <Button on:click={() => input?.click()}>Add files</Button>
  </div>
  <TextInput labelText="Note" />
  <FileUploaderDropContainer
    {...limits}
    {target}
    labelText="Contracts"
    bind:ref={input}
    bind:rejected
    on:add={(event) => upload(event.detail)}
  >
    <DataTable
      headers={[
        { key: "name", value: "Name" },
        { key: "size", value: "Size" },
      ]}
      {rows}
    />
  </FileUploaderDropContainer>
  <p data-testid="limits">
    Drop files anywhere on this page. {fileLimitsText(limits)}
  </p>
</main>
