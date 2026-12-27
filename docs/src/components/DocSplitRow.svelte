<script lang="ts">
  import { Column, Row, Stack, Text } from "carbon-components-svelte";
  import type { CarbonIconProps } from "carbon-icons-svelte";
  import type { Component } from "svelte";

  export let variant: "example" | "step" | "principle" = "example";
  export let icon: Component<CarbonIconProps> | undefined = undefined;
  export let step = "";
  export let title = "";
  export let description = "";
  $: rowClass =
    variant === "example"
      ? "example-row"
      : variant === "step"
        ? "step-row"
        : "principle-row";
</script>

<Row class={rowClass}>
  {#if $$slots.left}
    <slot name="left" />
  {:else if variant === "step"}
    <Column sm={4} md={8} lg={4}>
      <Stack gap={3}>
        <Text tag="span" type="heading-05" color="secondary">
          {step}
        </Text>
        <Stack gap={1}>
          <Text tag="h3" type="heading-03" color="primary">
            {title}
          </Text>
          <Text type="body-01" color="secondary" maxWidth="36ch">
            {description}
          </Text>
        </Stack>
      </Stack>
    </Column>
  {:else}
    <Column sm={4} md={2} lg={4}>
      <Stack gap={4}>
        <Text tag="h3" type="heading-04" color="primary">
          {title}
        </Text>
        {#if icon}
          <svelte:component this={icon} size={24} class="principle-icon" />
        {/if}
      </Stack>
    </Column>
    <Column sm={4} md={6} lg={8}>
      <Text type="body-02" color="secondary" maxWidth="52ch">
        {description}
      </Text>
    </Column>
  {/if}

  {#if $$slots.right}
    {#if $$slots.left}
      <slot name="right" />
    {:else}
      <Column sm={4} md={8} lg={12} xlg={8} class="code-col">
        <slot name="right" />
      </Column>
    {/if}
  {/if}
</Row>
