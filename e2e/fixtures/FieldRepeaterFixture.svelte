<script lang="ts">
  import {
    createForm,
    DatePicker,
    DatePickerInput,
    Dropdown,
    ErrorSummary,
    FieldRepeater,
    FluidForm,
    Form,
    FormRow,
    NumberInput,
    SaveBar,
    Select,
    SelectItem,
    TextInput,
  } from "carbon-components-svelte";

  const params = new URLSearchParams(window.location.search);
  const show = params.get("show") ?? "rows";
  const width = params.get("width");
  const count = Number(params.get("count") ?? 3);
  const max = Number(params.get("max") ?? 20);
  const min = Number(params.get("min") ?? 0);
  const layout = show === "stack" || show === "form-rows" ? "stack" : "row";
  const names = params.has("long")
    ? ["Maximiliane von Hohenberg-Wolkenstein AG", "Tomasz Nowak"]
    : ["Lena Vogt", "Tomasz Nowak", "Ines Duarte"];
  const roles = ["Orders", "Invoices", "Quality"];

  let people = names.slice(0, count).map((name, i) => ({
    name,
    mail: `${name.toLowerCase().split(" ")[0]}@example.com`,
    role: roles[i],
    share: 10 * (i + 1),
    from: "",
  }));
  const createItem = () => ({
    name: "",
    mail: "",
    role: "Orders",
    share: 0,
    from: "",
  });
  if (params.has("error")) people[1].mail = "tomasz.nowak";
  if (params.has("nameless")) people[1].name = "";

  type Person = (typeof people)[number];
  const isWrong = ({ mail }: Person) => mail !== "" && !mail.includes("@");
  // `?late` has the errors after a click, as from a submit.
  let checked = !params.has("late");

  // `?bar` has a `SaveBar` with a change.
  const bar = createForm({ initialValues: { note: "" }, submit: () => {} });
  if (params.has("bar")) bar.setValue("note", "New");
</script>

<div style:width={width ? `${width}px` : undefined} style:max-width="42rem">
  <svelte:component
    this={show === "fluid" ? FluidForm : Form}
    data-testid="form"
    on:submit={(e) => e.preventDefault()}
  >
    {#if params.has("summary")}
      <ErrorSummary
        focusOnShow={false}
        errors={[{ message: "Enter the full address.", fieldId: "mail-1" }]}
      />
    {/if}
    {#if !checked}
      <button type="button" on:click={() => (checked = true)}>Check</button>
    {/if}
    <FieldRepeater
      bind:items={people}
      {layout}
      collapsible={params.has("collapsible")}
      detailOf={(person) => `${person.mail}, ${person.role}`}
      errorCountOf={(person) => (checked && isWrong(person) ? 1 : 0)}
      {min}
      {max}
      disabled={params.has("disabled")}
      {createItem}
      columns={show === "rows" ? [3, 4, 2] : undefined}
      itemName="person"
      legendText="Contacts"
      helperText="Who we write to about orders and invoices. Up to 20."
      nameOf={(person) => person.name}
      let:index
    >
      {#if show === "form-rows"}
        <FormRow>
          <TextInput labelText="Name" bind:value={people[index].name} />
          <TextInput
            id="mail-{index}"
            labelText="Email"
            bind:value={people[index].mail}
            invalid={checked && isWrong(people[index])}
            invalidText="Enter the full address."
          />
        </FormRow>
        <FormRow>
          {#if params.has("bar")}
            <Dropdown
              labelText="For"
              bind:selectedId={people[index].role}
              items={roles.map((role) => ({ id: role, text: role }))}
            />
          {:else}
            <Select labelText="For" bind:selected={people[index].role}>
              {#each roles as role}<SelectItem
                  value={role}
                  text={role}
                />{/each}
            </Select>
          {/if}
          <TextInput labelText="Phone (optional)" />
        </FormRow>
        {#if params.has("nested")}
          <FieldRepeater
            items={[{}, {}]}
            layout="row"
            legendText="Deputies"
            itemName="deputy"
          >
            <TextInput labelText="Deputy" />
            <TextInput labelText="Extension" />
          </FieldRepeater>
        {/if}
      {:else}
        <TextInput labelText="Name" bind:value={people[index].name} />
      {/if}
      {#if show === "form-rows"}
        <!-- All fields are above. -->
      {:else if show === "controls"}
        <Select labelText="For" bind:selected={people[index].role}>
          {#each roles as role}<SelectItem value={role} text={role} />{/each}
        </Select>
        <NumberInput labelText="Share (%)" bind:value={people[index].share} />
        <DatePicker datePickerType="single" bind:value={people[index].from}>
          <DatePickerInput labelText="From" placeholder="mm/dd/yyyy" />
        </DatePicker>
      {:else}
        <TextInput
          labelText="Email"
          bind:value={people[index].mail}
          invalid={isWrong(people[index])}
          invalidText="Enter the full address."
        />
        <Select labelText="For" bind:selected={people[index].role}>
          {#each roles as role}<SelectItem value={role} text={role} />{/each}
        </Select>
      {/if}
      <svelte:fragment slot="empty">No contacts.</svelte:fragment>
    </FieldRepeater>
    {#if params.has("bar")}<SaveBar form={bar} />{/if}
  </svelte:component>
</div>
