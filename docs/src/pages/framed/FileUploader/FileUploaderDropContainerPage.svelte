<script>
  import {
    Button,
    DataTable,
    fileLimitsText,
    FileUploaderDropContainer,
    formatFileSize,
    Stack,
  } from "carbon-components-svelte";
  import Upload from "carbon-icons-svelte/lib/Upload.svelte";

  const limits = {
    accept: [".pdf", ".docx", ".xlsx"],
    minFileSize: 1,
    maxFileSize: 25_000_000,
    multiple: true,
  };

  let input = null;
  let rows = [
    { id: "a", name: "invoice-0934.pdf", size: "184 kB" },
    { id: "b", name: "annex-b-data-processing.docx", size: "640 kB" },
    { id: "c", name: "price-list-2027.xlsx", size: "920 kB" },
  ];

  function addRows(files) {
    const added = files.map((file) => ({
      id: crypto.randomUUID(),
      name: file.webkitRelativePath || file.name,
      size: formatFileSize(file.size),
    }));
    rows = [...added, ...rows];
  }
</script>

<Stack gap={6}>
  <h3>Contracts</h3>
  <Button icon={Upload} on:click={() => input?.click()}>Add files</Button>
  <FileUploaderDropContainer
    {...limits}
    target="window"
    labelText="Contracts"
    bind:ref={input}
    on:add={(event) => addRows(event.detail)}
  >
    <DataTable
      headers={[
        { key: "name", value: "Name" },
        { key: "size", value: "Size" },
      ]}
      {rows}
    />
  </FileUploaderDropContainer>
  <p class="bx--form__helper-text">
    Drop files anywhere on this page. {fileLimitsText(limits)}
  </p>
</Stack>
