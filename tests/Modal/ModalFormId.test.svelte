<script lang="ts">
  import Modal from "carbon-components-svelte/Modal/Modal.svelte";
  import type { ComponentProps } from "svelte";

  export let open = false;
  export let formId: ComponentProps<Modal>["formId"] = undefined;
  export let primaryButtonLoading = false;
  export let shouldSubmitOnEnter = true;
  export let passiveModal = false;
  export let onFormSubmit: (e: SubmitEvent) => void = () => {};
</script>

<Modal
  bind:open
  modalHeading="Form Modal"
  primaryButtonText="Submit"
  secondaryButtonText="Cancel"
  hasForm
  {formId}
  {primaryButtonLoading}
  {shouldSubmitOnEnter}
  {passiveModal}
  on:open
  on:close
  on:submit
  on:click:button--primary
>
  <form id="test-form" on:submit|preventDefault={onFormSubmit}>
    <input name="username" type="text" data-testid="username-input" />
    <input name="email" type="email" data-testid="email-input" />
    {#if passiveModal}
      <button type="submit">Sign in</button>
    {/if}
  </form>
</Modal>
