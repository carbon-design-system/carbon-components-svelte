<script lang="ts">
  import FileUploaderDropContainer from "carbon-components-svelte/FileUploader/FileUploaderDropContainer.svelte";
  import Modal from "carbon-components-svelte/Modal/Modal.svelte";
  import type { ComponentProps } from "svelte";

  export let onadd: ((files: ReadonlyArray<File>) => void) | undefined =
    undefined;
  export let rejected: ComponentProps<FileUploaderDropContainer>["rejected"] =
    [];
  export let modalOpen = false;
</script>

<p>Outside</p>
<input aria-label="Note" />
<input type="file" aria-label="Plain input" />
<FileUploaderDropContainer
  multiple
  labelText="Contracts"
  accept={[".pdf"]}
  bind:rejected
  on:add={(event) => onadd?.(event.detail)}
  {...$$restProps}
>
  <button type="button">Row</button>
  <FileUploaderDropContainer labelText="Nested box" />
</FileUploaderDropContainer>
<Modal open={modalOpen} modalHeading="Dialog" primaryButtonText="Send">
  <p>In the dialog</p>
</Modal>
<output data-testid="rejected">{rejected?.length}</output>
