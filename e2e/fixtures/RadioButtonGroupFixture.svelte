<script lang="ts">
  import { RadioButton, RadioButtonGroup } from "carbon-components-svelte";

  let selected = "one";
  let deselectSelected = "one";

  const invalid = { invalid: true, invalidText: "Choose a density" };
  const warn = { warn: true, warnText: "Compact is deprecated" };
  const statuses = [
    { id: "narrow", width: "12rem" },
    { id: "invalid-wrapped", width: "12rem", ...invalid },
    { id: "invalid-row", width: "30rem", ...invalid },
    { id: "warn-row", width: "30rem", ...warn },
  ];
</script>

<RadioButtonGroup
  data-testid="radio-group-choice"
  legendText="Choose one"
  bind:selected
>
  <RadioButton value="one" labelText="Option One" />
  <RadioButton value="two" labelText="Option Two" />
  <RadioButton value="three" labelText="Option Three" />
</RadioButtonGroup>

<p data-testid="selected-value">Selected: {selected}</p>

<RadioButtonGroup
  data-testid="radio-group-deselect"
  legendText="Deselectable option"
  allowDeselect
  bind:selected={deselectSelected}
>
  <RadioButton value="one" labelText="Option One" />
  <RadioButton value="two" labelText="Option Two" />
  <RadioButton value="three" labelText="Option Three" />
</RadioButtonGroup>

<p data-testid="deselect-selected-value">Selected: {deselectSelected}</p>

<RadioButtonGroup
  data-testid="radio-group-readonly"
  legendText="Readonly option"
  readonly
  selected="one"
>
  <RadioButton value="one" labelText="Option One" />
  <RadioButton value="two" labelText="Option Two" />
  <RadioButton value="three" labelText="Option Three" />
</RadioButtonGroup>

{#each [240, 320] as width}
  <div data-testid="box-{width}" style="width: {width}px">
    <RadioButtonGroup
      data-testid="radio-group-{width}"
      legendText="Density"
      selected="compact"
    >
      <RadioButton value="compact" labelText="Compact" />
      <RadioButton value="comfortable" labelText="Comfortable" />
      <RadioButton value="spacious" labelText="Spacious" />
      <RadioButton value="extra" labelText="Extra spacious" />
    </RadioButtonGroup>
  </div>
{/each}

<div data-testid="box-long-word" style="width: 12rem">
  <RadioButtonGroup
    data-testid="radio-group-long-word"
    legendText="Law"
    selected="long"
  >
    <RadioButton
      value="long"
      labelText="Datenschutzgrundverordnungskonformitätsprüfung"
    />
  </RadioButtonGroup>
</div>

{#each statuses as { id, width, ...props } (id)}
  <div style="width: {width}">
    <RadioButtonGroup
      data-testid="radio-group-{id}"
      legendText="Text"
      selected="compact"
      {...props}
    >
      <RadioButton value="compact" labelText="Compact" />
      <RadioButton value="comfortable" labelText="Comfortable" />
    </RadioButtonGroup>
  </div>
{/each}
