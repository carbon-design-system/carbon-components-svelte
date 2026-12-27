<script lang="ts">
  import { Scheduler } from "carbon-components-svelte";
  import type { ComponentProps } from "svelte";

  type Item = NonNullable<ComponentProps<Scheduler>["items"]>[number];

  const params = new URLSearchParams(location.search);
  const view = params.get("view") ?? "doors";
  if (params.has("rtl")) document.documentElement.dir = "rtl";
  const size = (params.get("size") ?? "md") as "sm" | "md" | "lg";

  const NOW = 852;

  const doors = [
    { id: 1, text: "1", detail: "Yard" },
    { id: 2, text: "2", detail: "Yard" },
    { id: 3, text: "3", detail: "Yard" },
    { id: 4, text: "4" },
    { id: 5, text: "5", off: "Broken, fitter tomorrow at 08:00" },
    { id: 6, text: "6" },
    { id: 7, text: "7", detail: "Cold" },
  ];
  // Door, start, end, town, pallets.
  const trucks: Array<[number, number, number, string, number]> = [
    [1, 780, 799, "Magdeburg", 13],
    [1, 805, 844, "Köln", 26],
    [1, 880, 899, "Dresden", 8],
    [1, 910, 939, "Siegen", 14],
    [1, 965, 1009, "Paderborn", 28],
    [1, 1115, 1139, "Kassel", 12],
    [2, 785, 834, "Frankfurt", 31],
    [2, 840, 869, "Nürnberg", 16],
    [2, 895, 924, "Fulda", 17],
    [2, 940, 959, "Hannover", 9],
    [2, 970, 1009, "Frankfurt", 25],
    [3, 780, 819, "Nürnberg", 24],
    [3, 835, 884, "Hannover", 31],
    [3, 940, 989, "Nürnberg", 31],
    [4, 780, 824, "Frankfurt", 29],
    [4, 830, 874, "Hannover", 27],
    [4, 880, 929, "Paderborn", 32],
    [4, 940, 979, "Paderborn", 24],
    [7, 840, 889, "Gießen", 31],
    [7, 1080, 1124, "Hamburg", 28],
  ];
  const kindAt = (from: number, to: number): Item["kind"] => {
    if (to < NOW) return "done";
    return from <= NOW ? "active" : undefined;
  };
  const plan: Item[] = [
    ...trucks.map(([row, from, to, text, pallets], index) => ({
      id: `T${index + 1}`,
      row,
      from,
      to,
      text,
      detail: String(pallets),
      label: `${text}, ${pallets} pallets`,
      movable: from > NOW,
      kind: kindAt(from, to),
    })),
    {
      id: "late",
      row: 6,
      from: 870,
      to: 915,
      text: "Bremen",
      detail: "27",
      label: "Bremen, 27 pallets",
      movable: true,
    },
    {
      id: "out",
      row: 6,
      from: 960,
      to: 1155,
      text: "Würzburg",
      detail: "19:15",
      kind: "neutral",
      deadline: true,
    },
  ];

  const DAYS = ["Tue 22", "Wed 23", "Thu 24", "Mon 28", "Tue 29"];
  const day = (index: number, hour = 7) => index * 1440 + hour * 60;
  const spans = [
    ...[0, 1, 2].map((index) => ({ from: day(index), to: day(index, 17) })),
    { from: day(2, 17), to: day(3), closed: true },
    ...[3, 4].map((index) => ({ from: day(index), to: day(index, 17) })),
  ];
  const bays = [
    { id: 1, text: "1", detail: "Pit" },
    { id: 2, text: "2", detail: "Pit" },
    { id: 3, text: "3", detail: "Lift" },
    { id: 4, text: "4", detail: "Paint" },
  ];
  const jobs: Item[] = [
    {
      id: "2240",
      row: 1,
      from: day(0, 13),
      to: day(0, 17),
      text: "2240",
      kind: "active",
    },
    {
      id: "1840",
      row: 1,
      from: day(1),
      to: day(1, 16),
      text: "1840 Clutch",
      movable: true,
    },
    {
      id: "2411",
      row: 2,
      from: day(1),
      to: day(1, 10),
      text: "2411",
      movable: true,
      deadline: true,
    },
    {
      id: "2502",
      row: 2,
      from: day(1, 12),
      to: day(2, 12),
      text: "2502 Gearbox",
      movable: true,
    },
    {
      id: "1736",
      row: 2,
      from: day(4),
      to: day(4, 12),
      text: "1736",
      movable: true,
      kind: "error",
    },
    {
      id: "1903",
      row: 3,
      from: day(0),
      to: day(1, 12),
      text: "1903 Engine",
      kind: "active",
    },
    {
      id: "2107",
      row: 3,
      from: day(3, 8),
      to: day(3, 13),
      text: "2107 Brakes",
      movable: true,
      deadline: true,
    },
    {
      id: "3310",
      row: 4,
      from: day(1),
      to: day(2, 17),
      text: "3310 Paint",
      movable: true,
    },
  ];

  const isDoors = view === "doors";
  let saved = isDoors ? plan : jobs;
  let held: ComponentProps<Scheduler>["held"] = null;
  let selectedId: string | number | undefined;
  let moves = "";

  if (params.has("held")) {
    selectedId = isDoors ? "late" : "2107";
    held = isDoors
      ? { id: "late", row: 4, from: 935 }
      : { id: "2107", row: 2, from: day(2, 14) };
  }

  /** What a page does: who comes after the held block waits. */
  function makeRoom(items: Item[], place: typeof held): Item[] {
    const moving = items.find((item) => item.id === place?.id);
    if (!place || !moving || !isDoors) return items;
    let free = place.from + moving.to - moving.from + 5;
    const waits = new Map<Item["id"], number>();
    for (const item of [...items].sort((a, b) => a.from - b.from)) {
      if (item.row !== place.row || item === moving || !item.movable) continue;
      if (item.from < place.from) continue;
      if (item.from < free) waits.set(item.id, free);
      free = Math.max(item.from, free) + item.to - item.from + 5;
    }
    return items.map((item) => {
      const from = waits.get(item.id);
      return from === undefined
        ? item
        : { ...item, was: item.from, from, to: from + item.to - item.from };
    });
  }

  $: items = makeRoom(saved, held);
</script>

{#if isDoors}
  <Scheduler
    labelText="Doors"
    rows={doors}
    {items}
    spans={[{ from: 780, to: 1200 }]}
    now={NOW}
    step={5}
    gap={5}
    locale="en-GB"
    {size}
    fits={(item, row) => (row.detail === "Cold") === (item.row === 7)}
    snap={(time) => Math.max(time, 855)}
    bind:held
    bind:selectedId
    on:move={({ detail: { id, row, from, to } }) => {
      moves += `${id} to ${row} at ${from}-${to};`;
      saved = makeRoom(saved, { id, row, from }).map((item) =>
        item.id === id ? { ...item, row, from, to } : item,
      );
    }}
  />
{:else}
  <Scheduler
    labelText="Workshop"
    rows={bays}
    {items}
    {spans}
    now={day(0, 14.2)}
    step={60}
    locale="en-GB"
    size="lg"
    bind:held
    bind:selectedId
    on:move={({ detail: { id, row, from, to } }) => {
      moves += `${id} to ${row} at ${from}-${to};`;
      saved = saved.map((item) =>
        item.id === id ? { ...item, row, from, to } : item,
      );
    }}
  >
    <svelte:fragment slot="tick" let:time>
      {DAYS[Math.floor(time / 1440)]}
    </svelte:fragment>
  </Scheduler>
{/if}
<p data-testid="moves">{moves}</p>
<button type="button">After</button>
