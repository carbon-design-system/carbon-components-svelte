<script lang="ts">
  import ComposedModal from "carbon-components-svelte/ComposedModal/ComposedModal.svelte";
  import ModalBody from "carbon-components-svelte/ComposedModal/ModalBody.svelte";
  import ModalHeader from "carbon-components-svelte/ComposedModal/ModalHeader.svelte";

  export let ariaLabel: string | undefined = undefined;
  export let ariaLabelledby: string | undefined = undefined;
  export let id: string | undefined = undefined;
</script>

<ComposedModal
  open
  {id}
  aria-label={ariaLabel}
  aria-labelledby={ariaLabelledby}
>
  <ModalHeader label="Label" title="Title" />
  <ModalBody>
    <p>Body</p>
  </ModalBody>
</ComposedModal>
