<script>
  import {
    fileLimitsText,
    FileUploader,
    FileUploaderRejections,
    Stack,
  } from "carbon-components-svelte";

  const limits = {
    accept: [".pdf", ".docx"],
    minFileSize: 1,
    maxFileSize: 1_000_000,
  };

  let rejected = [];
</script>

<Stack gap={5}>
  <FileUploaderRejections {...limits} bind:rejected />
  <FileUploader
    {...limits}
    multiple
    labelTitle="Contracts"
    labelDescription={fileLimitsText({ ...limits, multiple: true })}
    buttonLabel="Add files"
    status="edit"
    on:rejected={(event) => {
      rejected = event.detail;
    }}
  />
</Stack>
