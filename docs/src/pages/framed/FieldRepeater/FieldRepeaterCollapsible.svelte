<script>
  import {
    Button,
    FieldRepeater,
    Form,
    FormRow,
    Select,
    SelectItem,
    Stack,
    TextInput,
  } from "carbon-components-svelte";

  const topics = {
    orders: "Orders",
    invoices: "Invoices",
    quality: "Quality",
  };

  let people = [
    { name: "Lena Vogt", email: "lena.vogt@example.com", topic: "orders" },
    { name: "Tomasz Nowak", email: "tomasz.nowak", topic: "invoices" },
    { name: "Ines Duarte", email: "ines.duarte@example.com", topic: "quality" },
  ];
  let submitted = false;

  $: isWrong = ({ email }) => submitted && !email.includes("@");
</script>

<Form
  on:submit={(e) => {
    e.preventDefault();
    submitted = true;
  }}
>
  <Stack gap={7}>
    <FieldRepeater
      bind:items={people}
      collapsible
      legendText="Contacts"
      helperText="Save to see the entry with an error."
      itemName="person"
      nameOf={(person) => person.name}
      detailOf={(person) => `${person.email}, ${topics[person.topic]}`}
      errorCountOf={(person) => (isWrong(person) ? 1 : 0)}
      createItem={() => ({ name: "", email: "", topic: "orders" })}
      let:index
    >
      <FormRow>
        <TextInput labelText="Name" bind:value={people[index].name} />
        <TextInput
          labelText="Email"
          bind:value={people[index].email}
          invalid={isWrong(people[index])}
          invalidText="Enter the full address."
        />
      </FormRow>
      <Select labelText="For" bind:selected={people[index].topic}>
        {#each Object.entries(topics) as [value, text] (value)}
          <SelectItem {value} {text} />
        {/each}
      </Select>
    </FieldRepeater>
    <Button type="submit">Save</Button>
  </Stack>
</Form>
