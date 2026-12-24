<script lang="ts">
  import {
    Button,
    ComposedModal,
    Dialog,
    Modal,
    ModalBody,
    ModalHeader,
    NotificationQueue,
    SidePanel,
    Tearsheet,
  } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  const kind = params.get("kind") ?? "modal";
  const position = params.has("logical") ? "bottom-end" : undefined;
  let open = false;
  let queue: NotificationQueue | undefined;
  let innerQueue: NotificationQueue | undefined;
</script>

<!-- Keys, as the page behind an open dialog can't be clicked. -->
<svelte:window
  on:keydown={({ key }) => {
    if (key === "F7")
      (kind === "inside" ? innerQueue : queue)?.add({
        title: "Backup failed",
        action: { label: "Open backup" },
      });
    if (key === "F9") queue?.add({ title: "Copied", timeout: 1000 });
  }}
/>

<NotificationQueue bind:this={queue} {position} />
<main>
  <Button on:click={() => (open = true)}>Delete worker</Button>
</main>

{#if kind === "modal" || kind === "inside"}
  <Modal
    danger
    size="sm"
    bind:open
    modalHeading="Delete worker-fra-04?"
    primaryButtonText="Delete"
    secondaryButtonText="Cancel"
  >
    <p>The instance and its disk are deleted.</p>
    {#if kind === "inside"}
      <NotificationQueue bind:this={innerQueue} />
    {/if}
  </Modal>
{:else if kind === "composed"}
  <ComposedModal bind:open size="sm">
    <ModalHeader title="Delete worker-fra-04?" />
    <ModalBody>The instance and its disk are deleted.</ModalBody>
  </ComposedModal>
{:else if kind === "dialog"}
  <Dialog modal bind:open aria-label="Delete worker-fra-04?">
    <Button>Delete</Button>
  </Dialog>
{:else if kind === "tearsheet"}
  <Tearsheet bind:open title="Delete worker-fra-04?">
    The instance and its disk are deleted.
  </Tearsheet>
{:else}
  <SidePanel
    bind:open
    title="worker-fra-04"
    includeOverlay={kind === "panel-overlay"}
  >
    The instance and its disk are deleted.
  </SidePanel>
{/if}
