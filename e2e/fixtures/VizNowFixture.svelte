<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { Tile } from "carbon-components-svelte";
  import {
    EventTimeline,
    LineChart,
    StatusGrid,
  } from "carbon-components-svelte/viz";

  const states = {
    Running: "success",
    Setup: "info",
    Waiting: "neutral",
    "Needs a check": "warning",
    Stopped: "error",
  } as const;
  type State = keyof typeof states;

  const sites: Record<string, [number, Partial<Record<State, number[]>>]> = {
    Turin: [
      62,
      {
        Setup: [10],
        "Needs a check": [24, 25],
        Waiting: [42],
        Stopped: [58],
      },
    ],
    Porto: [
      48,
      { Stopped: [4], Waiting: [15, 16], Setup: [31], "Needs a check": [34] },
    ],
    Lyon: [41, { "Needs a check": [7], Setup: [20, 21], Waiting: [39] }],
    Ghent: [35, { Waiting: [12], "Needs a check": [28] }],
    Gdansk: [28, { Setup: [3], Waiting: [17, 18, 19], Stopped: [26] }],
  };
  const machines = Object.entries(sites).flatMap(([site, [count, others]]) =>
    Array.from({ length: count }, (_, i) => ({
      id: `${site}-${i + 1}`,
      name: `Press ${i + 1}`,
      site,
      state:
        Object.entries(others).find(([, list]) => list.includes(i + 1))?.[0] ??
        "Running",
    })),
  );
  const porto = machines.filter(({ site }) => site === "Porto");

  const at = (day: number, hour = 0) =>
    new Date(2026, 11, day, hour, (hour % 1) * 60);
  const week = [at(8), at(14, 14)] as const;
  const happened: Record<string, [number, number, string][]> = {
    Settings: [
      [8, 6, "Pressure up to 210 bar"],
      [10, 6, "Pressure back to 205 bar"],
    ],
    Repairs: [
      [9, 10.2, "New hose"],
      [11, 15.7, "New valve"],
    ],
    Alarms: [
      [8, 17, "Too hot"],
      [11, 13.5, "Pressure low"],
      [11, 14.2, "Pressure low"],
      [12, 9.7, "Pressure low"],
      [12, 21, "Too hot"],
      [13, 11.5, "Pressure low"],
      [14, 9.2, "Pressure low"],
      [14, 11.9, "Pressure low"],
      [14, 12.4, "Pressure low"],
      [14, 13.3, "Stopped by itself"],
    ],
    Checks: [8, 9, 10, 11, 12, 13].map((day) => [day, 14, "Daily check"]),
  };
  const events = Object.entries(happened).flatMap(([kind, list]) =>
    list.map(([day, hour, text]) => ({
      kind,
      machine: kind === "Checks" && day % 2 ? "Welder" : "Press 4",
      time: at(day, hour),
      text,
    })),
  );
  const kinds = {
    Settings: "info",
    Repairs: "success",
    Alarms: "error",
    Checks: "neutral",
  } as const;
  const pressure = Array.from({ length: 159 }, (_, hour) => ({
    time: at(8, hour),
    bar: Math.round(
      210 -
        Math.max(0, hour - 60) * 0.18 +
        Math.sin(hour * 1.7) * 1.2 -
        Math.max(0, hour - 151) * 6,
    ),
  }));
  const many = Array.from({ length: 1200 }, (_, i) => ({
    kind: "A very long name of a sensor in hall 12",
    time: at(8, (i * 158) / 1200),
  }));

  let machine: string | null = "Porto-4";
  let event: string | null = "Alarms/8";
  let heard = "";
</script>

<main>
  <h1 class="bx--visually-hidden">Now</h1>
  <StatusGrid
    data={machines}
    id="id"
    label="name"
    state="state"
    group="site"
    {states}
    title="Machines"
    subtitle="Monday, December 14, 2:00 PM"
    toolbar
    selectable
    bind:selected={machine}
    data-testid="sites"
  />
  <div class="stack">
    <LineChart
      data={pressure}
      x="time"
      y="bar"
      zero={false}
      title="Pressure, bar"
      syncId="week"
      height={160}
      margin={{ left: 64, right: 16 }}
    />
    <EventTimeline
      data={events}
      at="time"
      kind="kind"
      label="text"
      {kinds}
      domain={week}
      title="Events"
      labelWidth={64}
      syncId="week"
      toolbar
      on:hover={({ detail }) =>
        (heard = detail ? String(detail.events.length) : "")}
      data-testid="events"
    />
  </div>
  <div class="grid">
    <EventTimeline
      data={events}
      at="time"
      kind="kind"
      row="machine"
      label="text"
      {kinds}
      title="A row for each machine"
      data-testid="machines"
    />
    <EventTimeline
      data={events}
      at="time"
      kind="kind"
      label="text"
      {kinds}
      size="lg"
      selectable
      bind:selected={event}
      title="Large"
      data-testid="large"
    />
    <EventTimeline
      data={events}
      at="time"
      kind="kind"
      label="text"
      {kinds}
      size="sm"
      title="Small"
    />
    <EventTimeline
      data={events}
      at="time"
      kind="kind"
      label="text"
      {kinds}
      domain={[at(8, 6), at(14, 14)]}
      size="lg"
      labelWidth={64}
      title="An event at the start of the axis"
      data-testid="start"
    />
    <EventTimeline
      data={events}
      at="time"
      kind="kind"
      label="text"
      {kinds}
      domain={[at(11, 12), at(12, 11)]}
      title="A night"
    />
    <EventTimeline
      data={many}
      at="time"
      kind="kind"
      title="More events than there is room for"
      data-testid="many"
    />
    <StatusGrid
      data={porto}
      id="id"
      label="name"
      state="state"
      {states}
      size="sm"
      title="Small cells"
    />
    <StatusGrid
      data={porto}
      id="id"
      label="name"
      state="state"
      {states}
      title="Medium cells"
      data-testid="medium"
    />
    <Tile>
      <StatusGrid
        data={porto}
        id="id"
        label="name"
        state="state"
        {states}
        size="lg"
        selectable
        title="Large cells"
      />
    </Tile>
    <StatusGrid
      data={machines.filter(({ site }) => site !== "Turin")}
      id="id"
      label="name"
      state="site"
      title="Colors without a meaning"
    />
    <StatusGrid
      data={porto.map((machine, i) =>
        i % 9 ? machine : { ...machine, state: undefined },
      )}
      id="id"
      label="name"
      state="state"
      {states}
      title="Some without a state"
    />
    <EventTimeline
      data={events}
      at="time"
      kind="kind"
      title="Loading"
      loading
    />
    <StatusGrid
      data={[]}
      id="id"
      state="state"
      {states}
      title="Empty"
      emptyText="No machines"
    />
  </div>
  <p data-testid="state">
    {machine ?? "none"}, {event ?? "none"}, {heard || "none"}
  </p>
</main>

<style>
  main {
    display: grid;
    padding: 1rem;
    gap: 2rem;
    grid-template-columns: minmax(0, 1fr);
  }

  .stack {
    display: grid;
    gap: 1.5rem;
    grid-template-columns: minmax(0, 1fr);
  }

  .grid {
    display: grid;
    align-items: start;
    gap: 2rem;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 420px), 1fr));
  }
</style>
