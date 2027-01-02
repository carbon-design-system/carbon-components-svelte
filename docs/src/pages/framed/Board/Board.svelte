<script lang="ts">
  import { Board, Button, UserAvatar } from "carbon-components-svelte";
  import Add from "carbon-icons-svelte/lib/Add.svelte";

  const columns = [
    { id: "contract", title: "Contract" },
    { id: "connect", title: "Connection", limit: 4 },
    { id: "tests", title: "Tests", limit: 4 },
    { id: "rehearse", title: "Rehearsal", limit: 2 },
    { id: "live", title: "Open" },
  ];
  const order = columns.map(({ id }) => id);

  let items = [
    {
      id: 1,
      column: "contract",
      name: "Banco Ribeira",
      date: "Feb 1",
      owner: "Lena Vogt",
    },
    {
      id: 2,
      column: "contract",
      name: "Karpaty Bank",
      date: "Feb 8",
      owner: "Lena Vogt",
    },
    {
      id: 3,
      column: "contract",
      name: "Alpenkredit",
      date: "Feb 15",
      owner: "Lena Vogt",
    },
    {
      id: 4,
      column: "connect",
      name: "Daugava Banka",
      date: "Jan 18",
      owner: "Priya Raman",
    },
    {
      id: 5,
      column: "connect",
      name: "Cassa Levante",
      date: "Jan 25",
      owner: "Samuel Okafor",
    },
    {
      id: 6,
      column: "connect",
      name: "Adriatik Banka",
      date: "Jan 25",
      owner: "Samuel Okafor",
    },
    {
      id: 7,
      column: "tests",
      name: "Banque du Vercors",
      date: "Jan 11",
      owner: "Ana Costa",
    },
    {
      id: 8,
      column: "tests",
      name: "Caja del Ebro",
      date: "Jan 18",
      owner: "Ana Costa",
    },
    {
      id: 9,
      column: "tests",
      name: "Skagerbank",
      date: "Jan 18",
      owner: "Ana Costa",
    },
    {
      id: 10,
      column: "tests",
      name: "Saimaan Pankki",
      date: "Jan 25",
      owner: "Ana Costa",
    },
    {
      id: 11,
      column: "rehearse",
      name: "Moselbank",
      date: "Jan 4",
      owner: "Mei Tanaka",
    },
    {
      id: 12,
      column: "live",
      name: "Thessalia Bank",
      date: "Dec 7",
      owner: "Mei Tanaka",
    },
    {
      id: 13,
      column: "live",
      name: "Bank Podhale",
      date: "Dec 14",
      owner: "Ana Costa",
    },
  ];

  function add() {
    items = [
      ...items,
      {
        id: Math.max(...items.map(({ id }) => id)) + 1,
        column: "contract",
        name: "New bank",
        date: "Mar 1",
        owner: "Lena Vogt",
      },
    ];
  }
</script>

<Board
  labelText="New banks"
  {columns}
  {items}
  cardHeight="5.5rem"
  itemToString={(item) => item.name}
  canMove={(item, column) =>
    Math.abs(order.indexOf(String(column.id)) - order.indexOf(item.column)) ===
      1 || "One stage at a time"}
  on:move={({ detail }) => {
    items = detail.items;
  }}
  let:item
>
  <div class="card">
    <strong>{item.name}</strong>
    <div>
      {item.date}
      <UserAvatar name={item.owner} size="sm" />
    </div>
  </div>
  <svelte:fragment slot="columnEnd" let:column>
    {#if column.id === "contract"}
      <Button kind="ghost" size="small" icon={Add} on:click={add}>
        Add a bank
      </Button>
    {/if}
  </svelte:fragment>
</Board>

<style>
  .card {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    block-size: 100%;
    gap: 0.5rem;
  }

  strong {
    font-weight: 600;
  }

  .card div {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 0.75rem;
    line-height: 1rem;
    /* Below the handle, which is 2.375rem wide. */
    margin-inline-end: -1.625rem;
  }
</style>
