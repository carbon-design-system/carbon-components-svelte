<script lang="ts">
  import { ActionSet, Button, Layer } from "carbon-components-svelte";
  import Help from "carbon-icons-svelte/lib/Help.svelte";
  import Save from "carbon-icons-svelte/lib/Save.svelte";
</script>

<div class="bx--modal-footer" data-testid="plain-footer">
  <Button kind="secondary">Cancel</Button>
  <Button>Save</Button>
</div>

<div class="bx--modal-footer" data-testid="action-set-footer">
  <ActionSet size="lg">
    <Button kind="secondary">Cancel</Button>
    <Button>Save</Button>
  </ActionSet>
</div>

<div data-testid="page">
  <ActionSet size="lg">
    <Button kind="ghost">Learn more</Button>
    <Button>Save</Button>
  </ActionSet>
</div>

<Layer withBackground data-testid="layer">
  <ActionSet size="lg">
    <Button kind="ghost">Learn more</Button>
    <Button>Save</Button>
  </ActionSet>
</Layer>

{#each ["xl", "2xl"] as const as size (size)}
  <div data-testid="quarters-{size}">
    <ActionSet {size}>
      <Button kind="ghost" icon={Help}>Learn more</Button>
      <Button kind="secondary">Cancel</Button>
      <Button icon={Save}>Save changes</Button>
    </ActionSet>
  </div>
{/each}
