<script lang="ts">
  import {
    ComboBox,
    Dropdown,
    Form,
    FormSection,
    NumberInput,
    Select,
    SelectItem,
    TextInput,
  } from "carbon-components-svelte";

  type Key = "title" | "limit" | "color" | "since" | "owner";

  const params = new URLSearchParams(location.search);
  const isStateShown = params.has("states");
  const isIgnored = params.has("ignored");
  const step = params.has("decimal") ? 0.1 : 1;

  let charts: Record<Key, string | number | null>[] = [
    { title: "Checkout", limit: 5, color: "red", since: "6", owner: "ada" },
    { title: "Search", limit: 8, color: "blue", since: "9", owner: "bo" },
  ];
  let events: string[] = [];

  const colors = [
    { id: "red", text: "Red" },
    { id: "blue", text: "Blue" },
  ];
  const owners = [
    { id: "ada", text: "Ada Moreau" },
    { id: "bo", text: "Bo Lindqvist" },
  ];

  $: isMixed = (key: Key) => charts.some((one) => one[key] !== charts[0][key]);

  function setAll(type: string, key: Key, value: string | number | null) {
    events = [...events, `${type} ${value}`];
    if (!isIgnored) charts = charts.map((one) => ({ ...one, [key]: value }));
  }

  function adjust({ by, done }: { by: number; done: boolean }) {
    events = [...events, `adjust ${by} ${done}`];
    charts = charts.map((one) => ({
      ...one,
      limit: Math.max(0, Number(one.limit) + by),
    }));
  }

  const states = [
    { name: "One value", props: {}, mixed: false },
    { name: "Mixed", props: {}, mixed: true },
    { name: "Disabled", props: { disabled: true }, mixed: true },
    { name: "Read-only", props: { readonly: true }, mixed: true },
    {
      name: "Error",
      props: { invalid: true, invalidText: "Enter one value." },
      mixed: true,
    },
  ];
</script>

{#if isStateShown}
  <div class="states">
    {#each states as { name, props, mixed } (name)}
      <Form size={params.has("sm") ? "sm" : undefined}>
        <FormSection titleText={name}>
          <NumberInput
            fluid={params.has("fluid")}
            labelText="Limit"
            hideSteppers={params.has("sm")}
            suffix="s"
            value={5}
            {mixed}
            {...props}
          />
          <TextInput
            fluid={params.has("fluid")}
            labelText="Title"
            value="Checkout"
            {mixed}
            {...props}
          />
          <Select
            fluid={params.has("fluid")}
            labelText="Since"
            selected="6"
            {mixed}
            {...props}
          >
            <SelectItem value="6" text="06:00" />
            <SelectItem value="9" text="09:00" />
          </Select>
          <Dropdown
            fluid={params.has("fluid")}
            labelText="Color"
            items={colors}
            selectedId="red"
            clearable
            {mixed}
            {...props}
          />
          <ComboBox
            fluid={params.has("fluid")}
            labelText="Owner"
            items={owners}
            selectedId="ada"
            {mixed}
            {...props}
          />
        </FormSection>
      </Form>
    {/each}
  </div>
{:else}
  <Form>
    <FormSection titleText="Two charts">
      <NumberInput
        labelText="Limit"
        scrubbable
        suffix="s"
        {step}
        value={Number(charts[0].limit)}
        mixed={isMixed("limit")}
        on:adjust={(event) => adjust(event.detail)}
        on:change={(event) => setAll("change", "limit", event.detail)}
      />
      <TextInput
        labelText="Title"
        value={charts[0].title}
        mixed={isMixed("title")}
        on:change={(event) => setAll("change", "title", event.detail)}
      />
      <Select
        labelText="Since"
        selected={String(charts[0].since)}
        mixed={isMixed("since")}
        on:update={(event) => setAll("update", "since", event.detail)}
      >
        <SelectItem value="6" text="06:00" />
        <SelectItem value="9" text="09:00" />
      </Select>
      <Dropdown
        labelText="Color"
        items={colors}
        selectedId={String(charts[0].color)}
        mixed={isMixed("color")}
        on:select={(event) =>
          setAll("select", "color", event.detail.selectedId)}
      />
      <ComboBox
        labelText="Owner"
        items={owners}
        selectedId={String(charts[0].owner)}
        mixed={isMixed("owner")}
        on:select={(event) =>
          setAll("select", "owner", event.detail.selectedId)}
      />
    </FormSection>
  </Form>
  <output data-testid="events">{events.join(", ")}</output>
{/if}

<style>
  .states {
    display: grid;
    gap: 2rem;
    grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
  }
</style>
