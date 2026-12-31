<script lang="ts">
  import { Board, Checkbox, Stack } from "carbon-components-svelte";

  const columns = [
    { id: "todo", title: "To do" },
    { id: "doing", title: "In progress" },
    { id: "done", title: "Done" },
  ];
  let items = [
    { id: "certificate", column: "todo", name: "Renew the certificate" },
    { id: "addresses", column: "todo", name: "Allow the new addresses" },
    { id: "failover", column: "doing", name: "Rehearse a failover" },
  ];
  let fails = false;

  /** Stands in for your request. */
  async function save() {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    if (fails) throw new Error("The server doesn't answer.");
  }
</script>

<Stack gap={6}>
  <Checkbox labelText="The request fails" bind:checked={fails} />
  <Board
    labelText="Tasks"
    {columns}
    {items}
    itemToString={(item) => item.name}
    on:move={({ detail }) => {
      detail.waitUntil(
        save().then(() => {
          items = detail.items;
        }),
      );
    }}
    let:item
  >
    {item.name}
  </Board>
</Stack>
