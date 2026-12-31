<script>
  import {
    Checkbox,
    CheckboxGroup,
    Dropdown,
    Form,
    FormSection,
    NumberInput,
    TextInput,
  } from "carbon-components-svelte";

  let charts = [
    { id: 1, name: "Checkout", title: "Checkout time", limit: 5, color: "red" },
    { id: 2, name: "Search", title: "Search time", limit: 8, color: "red" },
    { id: 3, name: "Sign-in", title: "Sign-in time", limit: 5, color: "blue" },
  ];
  let selected = [1, 2, 3];

  $: chosen = charts.filter((chart) => selected.includes(chart.id));
  $: shared = (key) => {
    const value = chosen[0]?.[key];
    return { value, mixed: chosen.some((chart) => chart[key] !== value) };
  };
  $: title = shared("title");
  $: limit = shared("limit");
  $: color = shared("color");

  function update(change) {
    charts = charts.map((chart) =>
      selected.includes(chart.id) ? { ...chart, ...change(chart) } : chart,
    );
  }
</script>

<Form on:submit={(e) => e.preventDefault()}>
  <FormSection titleText="Charts" headingLevel={3}>
    <CheckboxGroup legendText="Change" bind:selected>
      {#each charts as chart (chart.id)}
        <Checkbox
          value={chart.id}
          labelText={`${chart.name}: “${chart.title}”, ${chart.limit} s, ${chart.color}`}
        />
      {/each}
    </CheckboxGroup>
  </FormSection>
  <FormSection titleText="Settings" headingLevel={3}>
    <TextInput
      labelText="Title"
      disabled={!chosen.length}
      value={title.value ?? ""}
      mixed={title.mixed}
      on:change={(e) => update(() => ({ title: e.detail }))}
    />
    <NumberInput
      labelText="Limit"
      suffix="s"
      scrubbable
      allowEmpty
      disabled={!chosen.length}
      value={limit.value ?? null}
      mixed={limit.mixed}
      on:change={(e) => update(() => ({ limit: e.detail }))}
      on:adjust={(e) =>
        update((chart) => ({ limit: Math.max(0, chart.limit + e.detail.by) }))}
    />
    <Dropdown
      labelText="Color"
      disabled={!chosen.length}
      items={[
        { id: "red", text: "Red" },
        { id: "blue", text: "Blue" },
      ]}
      selectedId={color.value}
      mixed={color.mixed}
      on:select={(e) => update(() => ({ color: e.detail.selectedId }))}
    />
  </FormSection>
</Form>
