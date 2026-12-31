<script lang="ts">
  import Modal from "carbon-components-svelte/Modal/Modal.svelte";
  import ActivityLanes from "carbon-components-svelte/viz/ActivityLanes/ActivityLanes.svelte";
  import type { ComponentProps } from "svelte";

  type Props = ComponentProps<ActivityLanes>;

  export let lanes: Props["lanes"];
  export let events: Props["events"];
  export let selected: Props["selected"] = undefined;
  export let playing = false;
  export let inModal = false;
  export let onselect: (event: unknown) => void = () => {};
</script>

{#if inModal}
  <Modal bind:open={inModal} modalHeading="Changes" passiveModal>
    <ActivityLanes {lanes} {events} bind:selected bind:playing playable />
  </Modal>
{:else}
  <ActivityLanes
    {lanes}
    {events}
    bind:selected
    bind:playing
    {...$$restProps}
    on:select={(e) => onselect(e.detail.event)}
  />
{/if}
