<script>
  import {
    FieldRepeater,
    Select,
    SelectItem,
    TextInput,
  } from "carbon-components-svelte";

  let people = [
    { name: "Lena Vogt", email: "lena.vogt@example.com", topic: "orders" },
    {
      name: "Tomasz Nowak",
      email: "tomasz.nowak@example.com",
      topic: "invoices",
    },
    { name: "Ines Duarte", email: "ines.duarte@example.com", topic: "quality" },
  ];
</script>

<FieldRepeater
  bind:items={people}
  layout="row"
  columns={[3, 4, 2]}
  legendText="Contacts"
  helperText="Who we write to about orders and invoices."
  itemName="person"
  nameOf={(person) => person.name}
  createItem={() => ({ name: "", email: "", topic: "orders" })}
  let:index
>
  <TextInput labelText="Name" bind:value={people[index].name} />
  <TextInput labelText="Email" bind:value={people[index].email} />
  <Select labelText="For" bind:selected={people[index].topic}>
    <SelectItem value="orders" text="Orders" />
    <SelectItem value="invoices" text="Invoices" />
    <SelectItem value="quality" text="Quality" />
  </Select>
</FieldRepeater>
