<script lang="ts">
  import {
    AILabel,
    Button,
    ComposedModal,
    Modal,
    ModalBody,
    ModalFooter,
    ModalHeader,
  } from "carbon-components-svelte";

  // Each modal hides its close button. `?composed` renders a
  // ComposedModal, `?decorator` a Modal with an AI label in the header,
  // and both a ComposedModal with an AI label.
  const params = new URLSearchParams(location.search);
  const composed = params.has("composed");
  const decorator = params.has("decorator");

  const label = "Billing account for the production workspace";
  const heading = "Move the monthly budget alerts to the billing contact";
</script>

{#if composed && decorator}
  <ComposedModal open size="sm" data-testid="modal">
    <AILabel slot="decorator">
      <p>Suggested from the last 90 days of alert activity.</p>
    </AILabel>
    <ModalHeader {label} title={heading} hideCloseButton />
    <ModalBody>
      <p>Alerts go to the workspace owner until you move them.</p>
    </ModalBody>
    <ModalFooter>
      <Button kind="secondary">Cancel</Button>
      <Button>Move alerts</Button>
    </ModalFooter>
  </ComposedModal>
{:else if composed}
  <ComposedModal open size="sm" data-testid="modal">
    <ModalHeader {label} title={heading} hideCloseButton />
    <ModalBody>
      <p>Alerts go to the workspace owner until you move them.</p>
    </ModalBody>
    <ModalFooter>
      <Button kind="secondary">Cancel</Button>
      <Button>Move alerts</Button>
    </ModalFooter>
  </ComposedModal>
{:else if decorator}
  <Modal
    open
    size="sm"
    hideCloseButton
    modalLabel={label}
    modalHeading={heading}
    primaryButtonText="Move alerts"
    secondaryButtonText="Cancel"
    data-testid="modal"
  >
    <AILabel slot="decorator">
      <p>Suggested from the last 90 days of alert activity.</p>
    </AILabel>
    <p>Alerts go to the workspace owner until you move them.</p>
  </Modal>
{:else}
  <Modal
    open
    size="sm"
    hideCloseButton
    modalLabel={label}
    modalHeading={heading}
    primaryButtonText="Move alerts"
    secondaryButtonText="Cancel"
    data-testid="modal"
  >
    <p>Alerts go to the workspace owner until you move them.</p>
  </Modal>
{/if}
