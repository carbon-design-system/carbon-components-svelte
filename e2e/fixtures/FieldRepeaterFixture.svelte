<script lang="ts">
  import {
    DatePicker,
    DatePickerInput,
    FieldRepeater,
    FluidForm,
    Form,
    FormRow,
    NumberInput,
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
</script>

<div style:width={width ? `${width}px` : undefined} style:max-width="42rem">
  <svelte:component
    this={show === "fluid" ? FluidForm : Form}
    data-testid="form"
    on:submit={(e) => e.preventDefault()}
  >
    <FieldRepeater
      bind:items={people}
      {layout}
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
          <TextInput labelText="Email" bind:value={people[index].mail} />
        </FormRow>
        <FormRow>
          <Select labelText="For" bind:selected={people[index].role}>
            {#each roles as role}<SelectItem value={role} text={role} />{/each}
          </Select>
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
          invalid={people[index].mail !== "" &&
            !people[index].mail.includes("@")}
          invalidText="Enter the full address."
        />
        <Select labelText="For" bind:selected={people[index].role}>
          {#each roles as role}<SelectItem value={role} text={role} />{/each}
        </Select>
      {/if}
      <svelte:fragment slot="empty">No contacts.</svelte:fragment>
    </FieldRepeater>
  </svelte:component>
</div>
