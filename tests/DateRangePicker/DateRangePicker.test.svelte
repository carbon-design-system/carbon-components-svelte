<script lang="ts">
  import DateRangePicker from "carbon-components-svelte/DateRangePicker/DateRangePicker.svelte";
  import type { ComponentProps } from "svelte";

  type Props = ComponentProps<DateRangePicker>;

  export let value: Props["value"] = null;
  export let compare = false;
  export let onchange: undefined | ((detail: unknown) => void) = undefined;

  let dates: Props["dates"] = null;
</script>

<DateRangePicker
  labelText="Period"
  {...$$restProps}
  bind:value
  bind:compare
  bind:dates
  on:change={({ detail }) => onchange?.(detail)}
/>

<output data-testid="value">{JSON.stringify(value)}</output>
<output data-testid="from">{dates?.from.toDateString()}</output>
<output data-testid="to">{dates?.to.toDateString()}</output>
