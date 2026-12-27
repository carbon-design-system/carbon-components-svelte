<script lang="ts">
  import { NumberInput, PasswordInput } from "carbon-components-svelte";

  const states = [
    { labelText: "Key" },
    { labelText: "Invalid key", invalid: true },
    { labelText: "Old key", warn: true },
    { labelText: "Shared key", readonly: true },
  ];
</script>

{#each ["xs", "sm", "md", "xl"] as const as size}
  <div
    data-testid={size}
    style:display="grid"
    style:gap="4px"
    style:width="280px"
    style:margin-bottom="24px"
  >
    <NumberInput {size} hideLabel labelText="Port" value={1911} />
    {#each states as state (state.labelText)}
      <PasswordInput
        {size}
        hideLabel
        type="text"
        value="Hamburg-1911-Rotterdam-1998-Oslo"
        {...state}
      />
    {/each}
  </div>
{/each}

<div data-testid="hide-tooltip" style:width="280px">
  <PasswordInput
    hideTooltip
    hideLabel
    labelText="Key without a tooltip"
    value="Hamburg-1911"
  />
</div>
