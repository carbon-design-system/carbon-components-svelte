<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { Tile } from "carbon-components-svelte";
  import {
    CalendarHeatmap,
    HorizonChart,
    LineChart,
    StateTimeline,
  } from "carbon-components-svelte/viz";

  let seed = 11;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const normal = () =>
    Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random());
  const at = (hours: number) => new Date(2026, 11, 14, 0, hours * 60);

  const plan: Record<string, [string, number, number][]> = {
    "Press 3": [
      ["Setup", 6, 6.5],
      ["Running", 6.5, 14],
      ["Setup", 14, 14.5],
      ["Running", 14.5, 22],
    ],
    "Press 4": [
      ["Setup", 6, 6.75],
      ["Running", 6.75, 11],
      ["Slow", 11, 13.33],
      ["Stopped", 13.33, 15.67],
      ["Running", 15.67, 22],
    ],
    Welder: [
      ["Running", 6.25, 14.1],
      ["Waiting", 14.1, 16.2],
      ["Running", 16.2, 22],
    ],
    Paint: [
      ["Running", 7, 12],
      ["Setup", 12, 12.75],
      ["Running", 12.75, 20.5],
    ],
    Packing: [
      ["Running", 7.5, 12],
      ["Waiting", 12, 12.5],
      ["Running", 12.5, 21.5],
    ],
  };
  const spans = Object.entries(plan).flatMap(([machine, list]) =>
    list.map(([state, from, to]) => ({
      machine,
      state,
      from: at(from),
      to: at(to),
    })),
  );
  const states = {
    Running: "success",
    Setup: "info",
    Slow: "warning",
    Waiting: "neutral",
    Stopped: "error",
  } as const;
  const load: Record<string, number> = {
    Running: 70,
    Slow: 40,
    Setup: 24,
    Waiting: 9,
    Stopped: 3,
  };
  const power = Object.entries(plan).flatMap(([machine, list]) =>
    Array.from({ length: 193 }, (_, i) => {
      const hour = 6 + i / 12;
      const state = list.find(([, from, to]) => hour >= from && hour < to)?.[0];
      return {
        machine,
        time: at(hour),
        kw: Math.round((state ? load[state] : 2) * (1 + normal() * 0.09)),
      };
    }),
  );
  const parts = Array.from({ length: 17 }, (_, i) => ({
    time: at(6 + i),
    parts: Math.round(420 + normal() * 18 - (i > 6 && i < 10 ? 220 : 0)),
  }));
  const days = Array.from({ length: 351 }, (_, i) => {
    const day = new Date(Date.UTC(2026, 0, 2 + i));
    return {
      day: day.toISOString().slice(0, 10),
      free: day.getUTCDay() % 6 === 0 || (i > 211 && i < 232),
      parts: Math.round(5600 + Math.sin(i / 38) * 700 + normal() * 380),
    };
  }).filter(({ free }) => !free);
  const visits = [
    "Warehouse 12, the pallets by the north gate",
    "Yard",
  ].flatMap((place, p) =>
    [
      ["Olga Sá", "2026-12-01", "2026-12-04"],
      ["Tom Bauer", "2026-12-04", "2026-12-11"],
      ["Noor Haddad", "2026-12-11", "2026-12-19"],
    ].map(([person, from, to], i) => ({
      place,
      person,
      from: p && i === 1 ? "2026-12-06" : from,
      to,
    })),
  );
  const change = ["Lisbon", "Porto", "Braga"].flatMap((site, s) =>
    Array.from({ length: 60 }, (_, week) => ({
      site,
      week,
      change: Math.round(Math.sin(week / 6 + s) * 30 + normal() * 4),
    })),
  );

  const balance = days.map(({ day, parts }, i) => ({
    day,
    change: i % 9 === 0 ? (i % 4) * 6 - 9 : Math.round((parts - 1100) * 1.4),
  }));
</script>

<main>
  <h1 class="bx--visually-hidden">Time</h1>
  <div class="grid">
    <div class="stack">
      <StateTimeline
        data={spans}
        row="machine"
        state="state"
        start="from"
        end="to"
        {states}
        title="Machines"
        labelWidth={64}
        syncId="day"
        toolbar
        data-testid="states"
      />
      <HorizonChart
        data={power}
        x="time"
        y="kw"
        series="machine"
        title="Power, kW"
        labelWidth={64}
        syncId="day"
        toolbar
        data-testid="horizon"
      />
      <LineChart
        data={parts}
        x="time"
        y="parts"
        title="Parts per hour"
        syncId="day"
        height={160}
        margin={{ left: 64, right: 16 }}
      />
    </div>
    <div class="stack">
      <StateTimeline
        data={visits}
        row="place"
        state="person"
        start="from"
        end="to"
        size="lg"
        title="On call"
        subtitle="December"
        rowHeader="Place"
        selectable
        selected="Yard/3"
        data-testid="visits"
      />
      <Tile>
        <StateTimeline
          data={spans}
          row="machine"
          state="state"
          start="from"
          end="to"
          {states}
          highlight={["Press 4"]}
          title="Press 4 stopped for its seals"
        />
      </Tile>
      <HorizonChart
        data={change}
        x="week"
        y="change"
        series="site"
        highlight={["Porto"]}
        selected={24}
        format={{ signDisplay: "exceptZero" }}
        title="Orders, change to the year before"
      />
    </div>
  </div>
  <CalendarHeatmap
    data={days}
    date="day"
    value="parts"
    title="Parts per day, 2026"
    toolbar
    data-testid="year"
  />
  <CalendarHeatmap
    data={balance}
    date="day"
    value="change"
    palette="red-cyan"
    title="Parts more or fewer than planned"
    data-testid="balance"
  />
  <div class="narrow">
    <CalendarHeatmap
      data={days}
      date="day"
      value="parts"
      weekStart={1}
      palette="purple-teal"
      title="A year that scrolls"
      selectable
      selected="2026-12-11"
      data-testid="narrow"
    />
  </div>
</main>

<style>
  main {
    display: grid;
    padding: 1rem;
    gap: 2rem;
    grid-template-columns: minmax(0, 1fr);
  }

  .grid {
    display: grid;
    align-items: start;
    gap: 2rem;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 500px), 1fr));
  }

  .stack {
    display: grid;
    gap: 1.5rem;
    grid-template-columns: minmax(0, 1fr);
  }

  .narrow {
    max-inline-size: 420px;
  }
</style>
