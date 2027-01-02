<script>
  import {
    breakpointObserver,
    DataTable,
    Dropdown,
    Toggle,
  } from "carbon-components-svelte";
  import Checkmark from "carbon-icons-svelte/lib/Checkmark.svelte";
  import { findSource, groups, savedRoles } from "../../../role-samples";

  export let roles = savedRoles;

  const isPhone = breakpointObserver().smallerThan("md");

  let onlyDifferences = false;
  /** The two roles that a phone shows. */
  let pair = ["accountant", "lead"];

  $: columns = $isPhone
    ? pair.flatMap((id) => roles.filter((role) => role.id === id))
    : roles;
  $: allRows = groups.flatMap((group) =>
    group.permissions.map(({ id, name }) => ({
      id,
      name,
      group: group.name,
      ...Object.fromEntries(
        columns.map((role) => [
          role.id,
          Boolean(findSource(roles, role.id, id)),
        ]),
      ),
    })),
  );
  $: rows = onlyDifferences
    ? allRows.filter(
        (row) => new Set(columns.map(({ id }) => row[id])).size > 1,
      )
    : allRows;
  $: headers = [
    $isPhone
      ? { key: "name", value: "Permission" }
      : {
          key: "name",
          value: "Permission",
          width: "20rem",
          columnPinned: "start",
        },
    ...columns.map(({ id, name }) => ({
      key: id,
      value: name,
      width: $isPhone ? "6.5rem" : "10rem",
    })),
  ];
</script>

{#if $isPhone}
  <div class="pair">
    {#each ["Compare", "With"] as labelText, index (labelText)}
      <Dropdown
        {labelText}
        selectedId={pair[index]}
        items={roles.map(({ id, name }) => ({
          id,
          text: name,
          disabled: id === pair[1 - index],
        }))}
        on:select={({ detail }) => {
          pair[index] = detail.selectedId;
        }}
      />
    {/each}
  </div>
{/if}
<div class="bar">
  <Toggle
    size="sm"
    hideLabel
    labelText="Only differences"
    labelA="Only differences"
    labelB="Only differences"
    bind:toggled={onlyDifferences}
  />
  <span role="status">{rows.length} of {allRows.length} permissions</span>
</div>
<DataTable
  size="short"
  rowHeader="name"
  groupBy="group"
  stickyHeader="page"
  {headers}
  {rows}
>
  <svelte:fragment slot="cell" let:cell>
    {#if cell.key === "name"}
      {cell.value}
    {:else if cell.value}
      <Checkmark aria-label="Yes" class="yes" />
    {:else}
      <span class="bx--visually-hidden">No</span>
    {/if}
  </svelte:fragment>
</DataTable>

<style>
  .pair {
    display: grid;
    gap: 1rem;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 9.5rem), 1fr));
    margin-block-end: 1rem;
  }

  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem 1rem;
    margin-block-end: 1rem;
    color: var(--cds-text-secondary);
    font-size: 0.875rem;
    line-height: 1.125rem;
  }

  :global(.yes) {
    display: block;
    fill: var(--cds-icon-primary);
  }
</style>
