<script>
  import { Modal } from "carbon-components-svelte";

  let open = false;
  let prompt = false;
</script>

<button type="button" on:click={() => (open = true)}>Edit profile</button>

<Modal
  bind:open
  modalHeading="Edit profile"
  primaryButtonText="Save"
  secondaryButtonText="Cancel"
  on:click:button--secondary={() => (prompt = true)}
>
  <p>Profile fields</p>
</Modal>

<Modal
  danger
  bind:open={prompt}
  modalHeading="Discard changes?"
  primaryButtonText="Discard"
  secondaryButtonText="Keep editing"
  on:click:button--secondary={() => (prompt = false)}
  on:click:button--primary={() => {
    prompt = false;
    open = false;
  }}
>
  <p>Your changes will be lost.</p>
</Modal>
