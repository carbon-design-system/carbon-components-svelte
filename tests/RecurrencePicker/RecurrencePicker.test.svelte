<script lang="ts">
  import RecurrencePicker from "carbon-components-svelte/RecurrencePicker/RecurrencePicker.svelte";
  import type { ComponentProps } from "svelte";

  export let value = "";
  export let startDate: Date | null = new Date(2026, 11, 8);
  export let disabledAction: "skip" | "next" = "skip";
  export let fieldProps: Omit<ComponentProps<RecurrencePicker>, "value"> = {};
  export let onChange: (detail: unknown) => void = () => {};
</script>

<RecurrencePicker
  bind:value
  bind:disabledAction
  startDate={startDate ?? undefined}
  {...fieldProps}
  on:change={(e) => onChange(e.detail)}
/>
<p data-testid="bound">{value}</p>
<p data-testid="action">{disabledAction}</p>
