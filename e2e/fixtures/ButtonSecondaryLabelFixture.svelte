<script lang="ts">
  import { Button } from "carbon-components-svelte";
  import DeliveryTruck from "carbon-icons-svelte/lib/DeliveryTruck.svelte";

  const kinds = [
    "primary",
    "secondary",
    "tertiary",
    "ghost",
    "danger",
    "danger-tertiary",
    "danger-ghost",
  ] as const;

  let loading = false;
</script>

<button type="button" data-testid="load" on:click={() => (loading = !loading)}>
  Load
</button>

{#each kinds as kind}
  <div
    style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: 1rem; margin-top: 1rem"
  >
    <Button {kind} {loading} secondaryLabel="€718.26" data-testid="{kind}-text">
      Book trip
    </Button>
    <Button
      {kind}
      {loading}
      shortcut="b"
      secondaryLabel="€718.26"
      data-testid="{kind}-keys"
    >
      Book trip
    </Button>
    <Button
      {kind}
      {loading}
      icon={DeliveryTruck}
      iconPosition="start"
      shortcut="b"
      secondaryLabel="Dec 28, €718.26"
      data-testid="{kind}-start"
    >
      Book trip
    </Button>
    <Button
      {kind}
      {loading}
      icon={DeliveryTruck}
      iconPosition="end"
      shortcut="b"
      size="xl"
      secondaryLabel="Dec 28, €718.26"
      data-testid="{kind}-end"
    >
      Book trip
    </Button>
    <div style="width: 13rem">
      <Button
        {kind}
        {loading}
        icon={DeliveryTruck}
        iconPosition="start"
        shortcut="b"
        secondaryLabel="Dec 28, 07:00 to 12:00, €718.26 with toll and diesel"
        data-testid="{kind}-long"
      >
        Book trip
      </Button>
    </div>
  </div>
{/each}
