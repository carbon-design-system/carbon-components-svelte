<script lang="ts">
  import { FileUploader } from "carbon-components-svelte";

  let rejectedMax: Array<{ file: File; reason: string }> = [];

  let filesMax: File[] = [];

  let filesPrepend: File[] = [];

  let filesIcon: File[] = [];

  let filesSize: File[] = [];
</script>

<section data-testid="section-max">
  <FileUploader
    data-testid="uploader-max"
    labelTitle="Max file size"
    labelDescription="Max 50 bytes."
    multiple
    maxFileSize={50}
    bind:files={filesMax}
    status="edit"
    buttonLabel="Add file"
    iconDescription="Remove file"
    on:rejected={(e) => {
      rejectedMax = e.detail;
    }}
  />
  <p data-testid="rejected-max-len">{rejectedMax.length}</p>
  {#if rejectedMax[0]}
    <p data-testid="rejected-max-reason">{rejectedMax[0].reason}</p>
  {/if}
</section>

<section data-testid="section-prepend">
  <FileUploader
    data-testid="uploader-prepend"
    labelTitle="Prepend order"
    multiple
    orderFiles="prepend"
    bind:files={filesPrepend}
    status="edit"
    buttonLabel="Add files"
    iconDescription="Remove file"
  />
</section>

<section data-testid="section-icon-fn">
  <FileUploader
    data-testid="uploader-icon-fn"
    labelTitle="Custom remove label"
    bind:files={filesIcon}
    status="edit"
    buttonLabel="Add file"
    iconDescription={(ctx) => `Custom remove ${ctx.fileName}`}
  />
</section>

<section data-testid="section-file-size">
  <FileUploader
    data-testid="uploader-file-size"
    labelTitle="File size"
    fileSize
    bind:files={filesSize}
    status="edit"
    buttonLabel="Add file"
    iconDescription="Remove file"
  />
</section>

<section data-testid="section-width" style="width: 312px">
  <FileUploader
    labelTitle="Row width"
    files={[new File(["a"], "logo.png"), new File(["b"], "invoice.pdf")]}
    status="edit"
    buttonLabel="Add file"
    iconDescription="Remove file"
  />
</section>
