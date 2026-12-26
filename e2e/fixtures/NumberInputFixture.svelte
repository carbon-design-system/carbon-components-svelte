<script lang="ts">
  import { NumberInput } from "carbon-components-svelte";

  const params = new URLSearchParams(window.location.search);
  let value = 10;
  let valueLocale = 1234.5;
  let valueNoWheel = 5;
  let valueScrub = 40;
</script>

<NumberInput
  data-testid="number-input-quantity"
  labelText="Quantity"
  bind:value
  min={0}
  max={100}
  step={1}
/>

<div data-testid="number-input-formatting">
  <NumberInput
    data-testid="number-input-locale"
    labelText="Amount (DE)"
    locale="de-DE"
    allowEmpty={true}
    bind:value={valueLocale}
    min={0}
    max={10000}
    step={0.1}
  />
  <span data-testid="number-input-locale-value" aria-live="polite">
    {valueLocale}
  </span>
</div>

<NumberInput
  data-testid="number-input-no-wheel"
  labelText="No wheel"
  bind:value={valueNoWheel}
  disableWheel={true}
  min={0}
  max={100}
/>

<div data-testid="number-input-fluid-neutral">
  <NumberInput
    fluid
    data-testid="number-input-fluid-neutral-input"
    labelText="Amount"
    value={10}
    min={0}
    max={100}
    step={1}
  />
</div>

<div
  data-testid="number-input-narrow"
  style:display="grid"
  style:grid-template-columns="7rem 10rem"
>
  <NumberInput labelText="Seats" size="sm" value={4} min={0} />
  <NumberInput labelText="Budget" value={32000} min={0} />
</div>

<NumberInput
  labelText="Opacity (%)"
  bind:value={valueScrub}
  scrubbable
  min={0}
  max={100}
/>
<div data-testid="number-input-scrub-value">{valueScrub}</div>

{#if params.has("invalid")}
  <NumberInput labelText="Seats left" value={180} invalid />
  <NumberInput labelText="Warn at, %" locale="de" value={180} invalid />
{/if}
