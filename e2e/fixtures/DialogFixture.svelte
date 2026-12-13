<script>
  import { Dialog, Modal } from "carbon-components-svelte";

  let modalOpen = false;
  let modalOpenCount = 0;
  let modalCloseCount = 0;
  /** @type {string | null} */
  let modalCloseTrigger = null;

  let nonModalOpen = false;

  // A Dialog opened from a Modal, whose Done closes both.
  let hostOpen = false;
  let stackedOpen = false;
</script>

<button
  type="button"
  data-testid="open-modal"
  on:click={() => (modalOpen = true)}
>
  Open modal dialog
</button>
<div data-testid="modal-open-count">{modalOpenCount}</div>
<div data-testid="modal-close-count">{modalCloseCount}</div>
<div data-testid="modal-close-trigger">{modalCloseTrigger ?? ""}</div>

<Dialog
  bind:open={modalOpen}
  modal
  aria-label="Modal dialog"
  data-testid="modal-dialog"
  on:open={() => (modalOpenCount += 1)}
  on:close={(e) => {
    modalCloseCount += 1;
    modalCloseTrigger = e.detail.trigger;
  }}
>
  <p>Modal content</p>
  <button type="button" data-testid="modal-focus-target">Focus target</button>
  <form method="dialog">
    <button type="submit" data-testid="modal-close-button">Close</button>
  </form>
</Dialog>

<button
  type="button"
  data-testid="open-non-modal"
  on:click={() => (nonModalOpen = true)}
>
  Open non-modal dialog
</button>
<button type="button" data-testid="outside-button">Outside button</button>

<Dialog
  bind:open={nonModalOpen}
  aria-label="Non-modal dialog"
  data-testid="non-modal-dialog"
>
  <p>Non-modal content</p>
</Dialog>

<button
  type="button"
  data-testid="open-host"
  on:click={() => (hostOpen = true)}
>
  Open host modal
</button>

<Modal bind:open={hostOpen} modalHeading="Host" passiveModal>
  <button
    type="button"
    data-testid="open-stacked"
    on:click={() => (stackedOpen = true)}
  >
    Open stacked dialog
  </button>
</Modal>

<Dialog bind:open={stackedOpen} modal aria-label="Stacked dialog">
  <button
    type="button"
    data-testid="stacked-done"
    on:click={() => {
      stackedOpen = false;
      hostOpen = false;
    }}
  >
    Done
  </button>
</Dialog>
