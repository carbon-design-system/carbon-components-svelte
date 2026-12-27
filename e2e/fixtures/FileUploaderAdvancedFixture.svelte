<script lang="ts">
  import { FileUploader } from "carbon-components-svelte";

  let filesSize: File[] = [];
</script>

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
