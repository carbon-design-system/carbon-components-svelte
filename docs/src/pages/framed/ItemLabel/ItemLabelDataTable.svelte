<script>
  import { DataTable, ItemLabel, UserAvatar } from "carbon-components-svelte";

  const headers = [
    { key: "name", value: "Name" },
    { key: "role", value: "Role" },
  ];
  const rows = [
    {
      id: "a",
      name: "Ada Lovelace",
      email: "ada@example.com",
      role: "Owner",
    },
    {
      id: "b",
      name: "Alan Turing",
      email: "alan@example.com",
      role: "Editor",
    },
    {
      id: "c",
      name: "Grace Hopper",
      email: "grace@example.com",
      role: "Viewer",
    },
  ];
</script>

<DataTable size="tall" sortable {headers} {rows}>
  <svelte:fragment slot="cell" let:row let:cell>
    {#if cell.key === "name"}
      <ItemLabel titleText={row.name} subtitleText={row.email}>
        <UserAvatar
          slot="start"
          size="sm"
          name={row.name}
          backgroundColor="auto"
        />
      </ItemLabel>
    {:else}
      {cell.value}
    {/if}
  </svelte:fragment>
</DataTable>
