<script lang="ts">
  import type { ComponentProps } from "svelte";
  import HoverCard from "../../src/HoverCard/HoverCard.svelte";
  import Modal from "../../src/Modal/Modal.svelte";

  export let modalOpen = true;
  export let open = true;
  export let portalCard: ComponentProps<HoverCard>["portalCard"] = undefined;
</script>

<Modal bind:open={modalOpen} passiveModal modalHeading="Members">
  <button type="button" data-testid="other">Other</button>
  <HoverCard bind:open {portalCard} aria-label="Profile">
    <a slot="trigger" href="/octocat">@octocat</a>
    <p>The Octocat</p>
  </HoverCard>
</Modal>
