<script>
  import {
    ContainedList,
    ContainedListItem,
    Scheduler,
    Stack,
  } from "carbon-components-svelte";

  const NOW = 852;
  const GAP = 5;

  const doors = [
    { id: 1, text: "Door 1" },
    { id: 2, text: "Door 2" },
    { id: 3, text: "Door 3", off: "Broken until tomorrow" },
    { id: 4, text: "Door 4" },
  ];

  /** @type {{ id: string; row: number; from: number; to: number; text: string; detail: string; movable?: boolean; was?: number; kind?: "done" | "active" }[]} */
  let trucks = [
    {
      id: "KS 41",
      row: 1,
      from: 785,
      to: 834,
      text: "Kassel",
      detail: "31",
      kind: "done",
    },
    {
      id: "N 208",
      row: 1,
      from: 840,
      to: 885,
      text: "Nürnberg",
      detail: "24",
      kind: "active",
    },
    {
      id: "PB 77",
      row: 1,
      from: 930,
      to: 975,
      text: "Paderborn",
      detail: "28",
      movable: true,
    },
    {
      id: "H 510",
      row: 2,
      from: 835,
      to: 880,
      text: "Hannover",
      detail: "27",
      kind: "active",
    },
    {
      id: "F 133",
      row: 2,
      from: 890,
      to: 930,
      text: "Fulda",
      detail: "17",
      movable: true,
    },
    {
      id: "HB 702",
      row: 4,
      from: 870,
      to: 915,
      text: "Bremen",
      detail: "27",
      movable: true,
    },
    {
      id: "GI 19",
      row: 4,
      from: 960,
      to: 1005,
      text: "Gießen",
      detail: "31",
      movable: true,
    },
  ];

  /** @type {{ id: string | number; row: string | number; from: number } | null} */
  let held = null;
  /** @type {string | number | undefined} */
  let selectedId = "HB 702";

  $: selected = trucks.find((truck) => truck.id === selectedId);
  $: places = selected?.movable ? bestPlaces(selected, trucks) : [];

  /** The trucks after a held one wait until it's gone. */
  function makeRoom(all, place) {
    const moving = all.find((truck) => truck.id === place?.id);
    if (!moving) return all;
    let free = place.from + moving.to - moving.from + GAP;
    const waits = new Map();
    for (const truck of [...all].sort((a, b) => a.from - b.from)) {
      const isBefore = truck.from < place.from;
      if (truck === moving || truck.row !== place.row || isBefore) continue;
      if (truck.from < free) waits.set(truck.id, free);
      free = Math.max(truck.from, free) + truck.to - truck.from + GAP;
    }
    return all.map((truck) => {
      const from = waits.get(truck.id);
      if (from === undefined) return truck;
      return {
        ...truck,
        was: truck.from,
        from,
        to: from + truck.to - truck.from,
      };
    });
  }

  /** The first free time at each door. */
  function bestPlaces(truck, all) {
    const length = truck.to - truck.from;
    return doors
      .filter((door) => !door.off)
      .map((door) => {
        let from = Math.ceil(NOW / 5) * 5;
        const others = all
          .filter((other) => other.row === door.id && other !== truck)
          .sort((a, b) => a.from - b.from);
        for (const other of others) {
          if (other.from >= from + length + GAP) break;
          from = Math.max(from, other.to + GAP);
        }
        return { door, from };
      })
      .sort((a, b) => a.from - b.from);
  }

  function clock(minute) {
    const hour = String(Math.floor(minute / 60)).padStart(2, "0");
    return `${hour}:${String(minute % 60).padStart(2, "0")}`;
  }

  function move({ id, row, from }) {
    trucks = makeRoom(trucks, { id, row, from }).map((truck) => {
      const { was, ...rest } = truck;
      if (truck.id !== id) return rest;
      return { ...rest, row, from, to: from + truck.to - truck.from };
    });
    held = null;
  }
</script>

<Stack gap={6}>
  <Scheduler
    labelText="Doors this afternoon"
    rows={doors}
    items={makeRoom(trucks, held)}
    spans={[{ from: 780, to: 1080 }]}
    now={NOW}
    step={5}
    gap={GAP}
    snap={(time) => Math.max(time, 855)}
    locale="en-GB"
    bind:held
    bind:selectedId
    on:move={({ detail }) => move(detail)}
  />
  {#if selected}
    <ContainedList labelText="First free times for {selected.text}">
      {#each places as { door, from } (door.id)}
        <ContainedListItem
          interactive
          on:click={() => move({ id: selected.id, row: door.id, from })}
          >Move to {door.text}, {clock(from)}</ContainedListItem
        >
      {:else}
        <ContainedListItem>It is at the door</ContainedListItem>
      {/each}
    </ContainedList>
  {/if}
</Stack>
