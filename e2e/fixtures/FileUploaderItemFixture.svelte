<script lang="ts">
  import {
    Button,
    FileDownloadItem,
    FileUploaderItem,
  } from "carbon-components-svelte";

  const names = new URLSearchParams(location.search).has("names");
  let invalid = false;
</script>

{#if names}
  <FileUploaderItem
    data-testid="signed"
    name="service-agreement-2027-rheinwerk-logistik-gmbh-signed.pdf"
    status="edit"
    fileSize={248_000}
  />
  <FileUploaderItem
    data-testid="draft"
    name="service-agreement-2027-rheinwerk-logistik-gmbh-draft-3.pdf"
    status="edit"
    fileSize={231_000}
  />
  <FileUploaderItem
    data-testid="small"
    size="small"
    name="service-agreement-2027-rheinwerk-logistik-gmbh-signed.pdf"
    status="complete"
    fileSize={248_000}
  />
  <FileUploaderItem
    data-testid="arabic"
    name="اتفاقية-الخدمة-لشركة-الخليج-للنقل-والخدمات-اللوجستية-موقعة.pdf"
    status="edit"
    fileSize={192_000}
  />
  <FileUploaderItem data-testid="arabic-short" name="عقد.pdf" status="edit" />
  <FileDownloadItem
    data-testid="download"
    href="data:,"
    name="service-agreement-2027-rheinwerk-logistik-gmbh-signed.pdf"
    fileSize={248_000}
  />
{:else}
  <Button size="small" on:click={() => (invalid = true)}>Reject file</Button>
  <FileUploaderItem
    name="report.pdf"
    status="edit"
    {invalid}
    errorSubject="File size exceeds limit"
    errorBody="500 KB max file size. Select a new file and try again."
  />
{/if}
