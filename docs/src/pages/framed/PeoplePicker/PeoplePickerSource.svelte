<script>
  import { createAsyncSource, PeoplePicker } from "carbon-components-svelte";

  const directory = [
    { id: 1, name: "Priya Raman", email: "priya.raman@example.com" },
    { id: 2, name: "Marcus Oyelaran", email: "marcus.oyelaran@example.com" },
    { id: 3, name: "Hannah Lindqvist", email: "hannah.lindqvist@example.com" },
    { id: 4, name: "Tomás Herrera", email: "tomas.herrera@example.com" },
    { id: 5, name: "Wei Zhang", email: "wei.zhang@example.com" },
  ];

  // Simulate a request to a directory service.
  const source = createAsyncSource(
    async (query, { signal }) => {
      await new Promise((resolve) => setTimeout(resolve, 600));
      signal.throwIfAborted();
      return directory.filter(({ name }) =>
        name.toLowerCase().includes(query.toLowerCase()),
      );
    },
    { debounce: 200 },
  );

  async function findPeople(entries, { signal }) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    signal.throwIfAborted();
    return entries.map((entry) =>
      directory.find(
        ({ name, email }) => name === entry || email === entry.toLowerCase(),
      ),
    );
  }

  let value = [];
</script>

<PeoplePicker labelText="Reviewers" {source} {findPeople} bind:value />
