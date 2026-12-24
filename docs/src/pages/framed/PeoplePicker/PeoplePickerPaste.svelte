<script>
  import {
    CodeSnippet,
    countPeople,
    PeoplePicker,
    Stack,
  } from "carbon-components-svelte";

  const people = [
    { id: 1, name: "Aiko Haddad", email: "aiko.haddad@example.com" },
    { id: 2, name: "Marcus Oyelaran", email: "marcus.oyelaran@example.com" },
    { id: 3, name: "Hannah Lindqvist", email: "hannah.lindqvist@example.com" },
  ];
  const list =
    "marcus.oyelaran@example.com; aiko.hadad@example.com, Hannah Lindqvist / Sam Unknown";

  let value = [];
  let unresolved = [];
</script>

<Stack gap={5}>
  <CodeSnippet type="single" code={list} />
  <PeoplePicker
    labelText="Attendees"
    placeholder="Paste the list here"
    items={people}
    bind:value
    bind:unresolved
  />
  <div>{countPeople(value)} picked, {unresolved.length} to check</div>
</Stack>
