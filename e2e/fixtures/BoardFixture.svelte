<script lang="ts">
  import { Board, Button, Link } from "carbon-components-svelte";

  const params = new URLSearchParams(window.location.search);
  const slow = params.has("slow");
  const fail = params.has("fail");
  if (params.has("rtl")) document.documentElement.dir = "rtl";

  const stages = ["contract", "connect", "tests", "rehearse", "live"];
  const columns = [
    { id: "contract", title: "Contract" },
    { id: "connect", title: "Connection", limit: 4 },
    { id: "tests", title: "Tests", limit: 4 },
    { id: "rehearse", title: "Rehearsal", limit: 2 },
    { id: "live", title: "Open" },
  ];
  const banks = {
    contract: ["Banco Ribeira", "Karpaty Bank", "Alpenkredit"],
    connect: ["Daugava Banka", "Cassa Levante", "Adriatik Banka"],
    tests: ["Banque du Vercors", "Caja del Ebro", "Skagerbank", "Saimaan"],
    rehearse: ["Moselbank"],
    live: [],
  };

  let items = Object.entries(banks).flatMap(([column, names]) =>
    names.map((name) => ({ id: name.toLowerCase(), name, column })),
  );
</script>

<div style="padding: 1rem">
  <Board
    labelText="New banks"
    {columns}
    {items}
    cardHeight={params.has("auto") ? undefined : "5.5rem"}
    itemToString={(item) => item.name}
    canMove={(item, column) =>
      Math.abs(
        stages.indexOf(String(column.id)) - stages.indexOf(item.column),
      ) === 1 || "One stage at a time"}
    on:move={({ detail }) => {
      if (!slow && !fail) {
        items = detail.items;
        return;
      }
      detail.waitUntil(
        new Promise<void>((resolve, reject) => {
          setTimeout(() => {
            if (fail) return reject(new Error("503"));
            items = detail.items;
            resolve();
          }, 500);
        }),
      );
    }}
    let:item
  >
    <strong>{item.name}</strong>
    <p><Link href="#{item.id}">Contract</Link></p>
    <svelte:fragment slot="columnEnd" let:column>
      {#if column.id === "contract"}
        <Button kind="ghost" size="small">Add a bank</Button>
      {/if}
    </svelte:fragment>
  </Board>
</div>
