<script lang="ts">
  import {
    ContainedList,
    ContainedListItem,
    DataTable,
    ItemLabel,
    Tag,
    Tile,
    UserAvatar,
  } from "carbon-components-svelte";
  import WarningAltFilled from "carbon-icons-svelte/lib/WarningAltFilled.svelte";

  const headers = [
    { key: "name", value: "Name" },
    { key: "role", value: "Role" },
  ] as const;
  const rows = [
    { id: "ada", name: "Ada Lovelace", role: "Owner" },
    { id: "alan", name: "Alan Turing", role: "Editor" },
  ];
  const long =
    "Reconcile the supplier invoices for the third quarter before the audit";
</script>

<main>
  <h1>Item label</h1>
  <DataTable size="tall" {headers} {rows}>
    <svelte:fragment slot="cell" let:row let:cell>
      {#if cell.key === "name"}
        <ItemLabel titleText={row.name} subtitleText="{row.id}@example.com">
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
  <ContainedList labelText="Tasks">
    <ContainedListItem>
      <ItemLabel
        href="#task"
        titleText={long}
        subtitleText="Harrow & Finch Ltd."
      >
        <WarningAltFilled slot="start" />
        <Tag slot="end" type="red">Overdue</Tag>
      </ItemLabel>
    </ContainedListItem>
    <ContainedListItem>
      <ItemLabel truncate href="#task" titleText={long} subtitleText={long}>
        <WarningAltFilled slot="start" />
        <Tag slot="end">Open</Tag>
      </ItemLabel>
    </ContainedListItem>
    <ContainedListItem>
      <ItemLabel titleText="One line">
        <WarningAltFilled slot="start" />
      </ItemLabel>
    </ContainedListItem>
  </ContainedList>
  <Tile style="max-width: 12rem">
    <ItemLabel
      variant="heading"
      titleText="Order platform"
      subtitleText="Updated today"
    >
      <Tag slot="end" type="green">Healthy</Tag>
    </ItemLabel>
  </Tile>
  <div
    data-testid="title-only"
    style="display: grid; grid-template-columns: repeat(2, 10rem)"
  >
    <ItemLabel titleText="Reconcile the supplier invoices for March">
      <WarningAltFilled slot="start" />
    </ItemLabel>
    <ItemLabel titleText="Ada Lovelace">
      <UserAvatar
        slot="start"
        size="md"
        name="Ada Lovelace"
        backgroundColor="auto"
      />
    </ItemLabel>
  </div>
</main>
