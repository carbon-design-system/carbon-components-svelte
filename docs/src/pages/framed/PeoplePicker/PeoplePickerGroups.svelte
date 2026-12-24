<script>
  import { PeoplePicker } from "carbon-components-svelte";

  const people = [
    { id: 1, name: "Priya Raman", email: "priya.raman@example.com" },
    { id: 2, name: "Marcus Oyelaran", email: "marcus.oyelaran@example.com" },
    { id: 3, name: "Hannah Lindqvist", email: "hannah.lindqvist@example.com" },
  ];
  const directory = [
    {
      id: 1,
      type: /** @type {const} */ ("group"),
      name: "Design",
      memberCount: 2,
    },
    ...people,
  ];

  let value = [];

  // Simulate a request to a directory service.
  async function loadMembers(_group, { signal }) {
    await new Promise((resolve) => setTimeout(resolve, 800));
    signal.throwIfAborted();
    return people.slice(1);
  }
</script>

<PeoplePicker
  labelText="Attendees"
  helperText="A group adds the people who are in it now"
  groups="expand"
  items={directory}
  {loadMembers}
  bind:value
/>
