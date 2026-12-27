<script lang="ts">
  import {
    Button,
    ButtonSet,
    ComboButton,
    MenuButton,
    MenuItem,
  } from "carbon-components-svelte";
  import Add from "carbon-icons-svelte/lib/Add.svelte";
  import Send from "carbon-icons-svelte/lib/Send.svelte";

  const kinds = [
    "primary",
    "secondary",
    "tertiary",
    "ghost",
    "danger",
    "danger-tertiary",
    "danger-ghost",
  ] as const;
  const sizes = ["xs", "small", "field", "default", "lg", "xl"] as const;
</script>

<div class="page">
  <div class="row" data-testid="kinds">
    {#each kinds as kind (kind)}
      <Button {kind} size="field" icon={Send}>Send {kind}</Button>
      <Button {kind} size="field">Save</Button>
    {/each}
  </div>
  <div class="row" data-testid="sizes">
    {#each sizes as size (size)}
      <Button {size} icon={Add}>Add {size}</Button>
      <Button kind="ghost" {size} icon={Add}>Add {size}</Button>
    {/each}
    <Button expressive icon={Add}>Expressive</Button>
  </div>
  <div class="row" data-testid="states">
    <Button size="field" iconPosition="start" icon={Add}>Icon first</Button>
    <Button size="field" shortcut="mod+Enter" icon={Send}>Send</Button>
    <Button size="field" shortcut="mod+S">Save</Button>
    <Button size="field" loading loadingDescription="Sending" icon={Send}>
      Sending
    </Button>
    <Button size="field" loading loadingDescription="Saving">Saving</Button>
    <Button size="field" disabled icon={Send}>Send</Button>
    <Button size="field" icon={Send} secondaryLabel="To 14 people">Send</Button>
    <Button size="field" icon={Add} iconDescription="Add" />
    <Button kind="ghost" size="field" icon={Add} iconDescription="Add line" />
    <ComboButton size="md" labelText="Send now">
      <MenuItem labelText="Send later" />
    </ComboButton>
    <MenuButton size="md" labelText="Actions">
      <MenuItem labelText="Mark as paid" />
    </MenuButton>
  </div>
  <div class="row" data-testid="sets">
    <ButtonSet>
      <Button kind="secondary">Cancel</Button>
      <Button icon={Send}>Send</Button>
    </ButtonSet>
    <ButtonSet stacked>
      <Button kind="secondary">Cancel</Button>
      <Button icon={Send}>Send</Button>
    </ButtonSet>
  </div>
</div>

<style>
  .page {
    --ccs-button-align: center;
    --ccs-button-text: center;
    --ccs-button-start: 1.25rem;
    --ccs-button-end: 1.25rem;
    --ccs-button-gap: 0.5rem;
    --ccs-button-weight: 600;
    --ccs-button-radius: 0.5rem;
    --ccs-button-icon-position: static;
    --ccs-button-icon-order: -1;
    --ccs-button-set-gap: 0.75rem;

    display: grid;
    gap: 2rem;
  }

  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 1rem;
  }
</style>
