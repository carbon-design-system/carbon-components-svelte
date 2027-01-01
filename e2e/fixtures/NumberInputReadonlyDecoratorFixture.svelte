<script lang="ts">
  import { AILabel, NumberInput, TextInput } from "carbon-components-svelte";

  const sizes = ["xs", "sm", undefined, "xl"] as const;
</script>

<div style="width: 16rem; padding: 1rem">
  {#each sizes as size}
    <div data-testid={size ?? "md"}>
      <NumberInput
        {size}
        readonly
        hideSteppers
        labelText="Replicas"
        value={123456789012}
      >
        <AILabel slot="decorator" />
      </NumberInput>
    </div>
    <div data-testid="text-{size ?? 'md'}">
      <TextInput
        {size}
        readonly
        labelText="Consignee"
        value="Northern Harbour Logistics, Hamburg"
      >
        <AILabel slot="decorator" />
      </TextInput>
    </div>
  {/each}
</div>
