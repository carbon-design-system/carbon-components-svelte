<script lang="ts">
  import { Stack, Text } from "carbon-components-svelte";
  import type { CarbonIconProps } from "carbon-icons-svelte";
  import type { Component } from "svelte";

  export let items: {
    icon: Component<CarbonIconProps>;
    title: string;
    body: string;
  }[] = [];
</script>

<div class="benefit-grid">
  {#each items as item (item.title)}
    <Stack gap={2}>
      <svelte:component this={item.icon} size={20} class="benefit-icon" />
      <Text tag="h4" type="heading-02" color="primary">
        {item.title}
      </Text>
      <Text type="body-01" color="secondary" maxWidth="48ch">
        {item.body}
      </Text>
    </Stack>
  {/each}
</div>
