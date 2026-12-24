<script>
  import { PeoplePicker } from "carbon-components-svelte";

  const people = [
    {
      id: "u-1042",
      name: "Priya Raman",
      description: "Engineer, Berlin",
    },
    {
      id: "u-2290",
      name: "Marcus Oyelaran",
      description: "Designer, Austin",
    },
    {
      id: "u-3118",
      name: "Hannah Lindqvist",
      description: "Product manager, Dublin",
    },
  ];

  let value = [people[0]];
</script>

<PeoplePicker
  labelText="Owner"
  multiple={false}
  items={people}
  suggestions={people.slice(1)}
  bind:value
/>
