<script lang="ts">
  import { NumberInput, PasswordInput } from "carbon-components-svelte";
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
    <PasswordInput
      {size}
      hideLabel
      labelText="Key"
      type="text"
      value="Hamburg-1911-Rotterdam-1998-Oslo"
    />
    <PasswordInput
      {size}
      hideLabel
      labelText="Invalid key"
      type="text"
      value="Hamburg-1911-Rotterdam-1998-Oslo"
      invalid
    />
    <PasswordInput
      {size}
      hideLabel
      labelText="Old key"
      type="text"
      value="Hamburg-1911-Rotterdam-1998-Oslo"
      warn
    />
    <PasswordInput
      {size}
      hideLabel
      labelText="Shared key"
      type="text"
      value="Hamburg-1911-Rotterdam-1998-Oslo"
      readonly
    />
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
