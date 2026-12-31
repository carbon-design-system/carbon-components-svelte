<script>
  import {
    FieldRepeater,
    FormRow,
    Select,
    SelectItem,
    TextInput,
  } from "carbon-components-svelte";

  let people = [
    {
      name: "Lena Vogt",
      email: "lena.vogt@example.com",
      topic: "orders",
      phone: "",
    },
    {
      name: "Tomasz Nowak",
      email: "tomasz.nowak@example.com",
      topic: "invoices",
      phone: "",
    },
  ];
</script>

<FieldRepeater
  bind:items={people}
  legendText="Contacts"
  helperText="Who we write to about orders and invoices."
  itemName="person"
  nameOf={(person) => person.name}
  createItem={() => ({ name: "", email: "", topic: "orders", phone: "" })}
  let:index
>
  <FormRow>
    <TextInput labelText="Name" bind:value={people[index].name} />
    <TextInput labelText="Email" bind:value={people[index].email} />
  </FormRow>
  <FormRow>
    <Select labelText="For" bind:selected={people[index].topic}>
      <SelectItem value="orders" text="Orders" />
      <SelectItem value="invoices" text="Invoices" />
      <SelectItem value="quality" text="Quality" />
    </Select>
    <TextInput labelText="Phone (optional)" bind:value={people[index].phone} />
  </FormRow>
</FieldRepeater>
