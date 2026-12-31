<script>
  import {
    Checkbox,
    Dropdown,
    Form,
    FormSection,
    NumberInput,
  } from "carbon-components-svelte";

  let hasLimit = true;
</script>

<div>
  <Form layout="panel" size="sm" on:submit={(e) => e.preventDefault()}>
    <FormSection titleText="Data" headingLevel={3}>
      <Dropdown
        labelText="Shows"
        selectedId="p99"
        items={[
          { id: "p99", text: "Slowest 1%" },
          { id: "p50", text: "Median" },
        ]}
      />
      <Dropdown
        labelText="Compare with"
        selectedId="last"
        items={[
          { id: "none", text: "Nothing" },
          { id: "last", text: "Last week" },
        ]}
      />
    </FormSection>
    <FormSection titleText="Axis" headingLevel={3}>
      <NumberInput labelText="From" hideSteppers suffix="s" value={0} />
      <NumberInput labelText="To" hideSteppers suffix="s" value={20} />
    </FormSection>
    <FormSection titleText="Limit" headingLevel={3}>
      <Checkbox labelText="Draw the limit" bind:checked={hasLimit} />
      <NumberInput
        labelText="Limit"
        hideSteppers
        suffix="s"
        value={10}
        disabled={!hasLimit}
      />
    </FormSection>
  </Form>
</div>

<style>
  div {
    max-width: 20rem;
    border: 1px solid var(--cds-border-subtle);
  }
</style>
