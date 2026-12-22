<script lang="ts">
  import { Button } from "carbon-components-svelte";
  import Add from "carbon-icons-svelte/lib/Add.svelte";

  const kinds = [
    "primary",
    "secondary",
    "tertiary",
    "ghost",
    "danger",
    "danger-tertiary",
    "danger-ghost",
  ] as const;
  const sizes = ["small", "field", "default", "lg", "xl"] as const;
  const iconOnlySizes = ["xs", "small", "field", "default"] as const;
</script>

<!--
  Every button kind at every size with a text + icon layout and icon-only,
  plus expressive and icon-only expressive. Snapshot coverage for the `.bx--btn__icon` fill
  rules across sizes.
-->
{#each kinds as kind}
  <div data-testid="size-{kind}">
    {#each sizes as size}
      <Button {kind} {size} icon={Add}>Text</Button>
    {/each}
    <Button {kind} expressive icon={Add}>Text</Button>
    <Button {kind} expressive icon={Add} iconDescription="Add" />
  </div>
{/each}

{#each kinds as kind}
  <div data-testid="icon-only-{kind}">
    {#each iconOnlySizes as size}
      <Button {kind} {size} icon={Add} aria-label="Add" />
    {/each}
  </div>
{/each}
