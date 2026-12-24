<script>
  import { PeoplePicker } from "carbon-components-svelte";

  const people = [
    {
      id: "u-1042",
      name: "Priya Raman",
      email: "priya.raman@example.com",
      description: "Engineer, Berlin",
    },
    {
      id: "u-2290",
      name: "Marcus Oyelaran",
      email: "marcus.oyelaran@example.com",
      description: "Designer, Austin",
    },
    {
      id: "u-3118",
      name: "Hannah Lindqvist",
      email: "hannah.lindqvist@example.com",
      description: "Product manager, Dublin",
    },
    {
      id: "u-4501",
      name: "Tomás Herrera",
      email: "tomas.herrera@example.com",
      description: "Engineer, São Paulo",
    },
  ];

  let value = [people[1]];
</script>

<PeoplePicker
  labelText="Reviewers"
  placeholder="Name, email or role"
  items={people}
  bind:value
/>
