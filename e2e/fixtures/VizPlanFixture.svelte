<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { Tag } from "carbon-components-svelte";
  import { GanttChart } from "carbon-components-svelte/viz";

  type Task = {
    id: string;
    name: string;
    stream: string;
    start: string;
    end: string;
    done: number;
    after?: string | string[];
    owner?: string;
    cost?: number;
    site?: string;
  };
  const tasks: Task[] = (
    [
      ["bay", "Clear the bay", "Hall", "2026-11-02", "2026-11-13", 1],
      ["floor", "Pour the floor", "Hall", "2026-11-16", "2026-12-04", 1, "bay"],
      [
        "power",
        "Lay the power line",
        "Hall",
        "2026-11-23",
        "2026-12-09",
        0.7,
        "bay",
      ],
      [
        "test",
        "Test the power line",
        "Hall",
        "2026-12-10",
        "2026-12-16",
        0,
        "power",
      ],
      ["build", "Build the press", "Press", "2026-11-02", "2026-12-11", 1],
      [
        "accept",
        "Accept at the supplier",
        "Press",
        "2026-12-14",
        "2026-12-18",
        0.2,
        "build",
      ],
      [
        "ship",
        "Ship to Porto",
        "Press",
        "2027-01-04",
        "2027-01-08",
        0,
        "accept",
      ],
      [
        "set",
        "Set in place",
        "Press",
        "2027-01-11",
        "2027-01-20",
        0,
        ["ship", "floor"],
      ],
      [
        "connect",
        "Connect",
        "Press",
        "2027-01-21",
        "2027-01-29",
        0,
        ["set", "test"],
      ],
      ["dies", "Cut the dies", "Tools", "2026-11-16", "2027-01-15", 0.5],
      [
        "fit",
        "Fit the dies",
        "Tools",
        "2027-02-01",
        "2027-02-05",
        0,
        ["connect", "dies"],
      ],
      ["hire", "Hire two operators", "People", "2026-11-09", "2026-12-23", 0.5],
      ["train", "Train them", "People", "2027-01-11", "2027-02-05", 0, "hire"],
      [
        "trial",
        "Trial run",
        "Start",
        "2027-02-08",
        "2027-02-17",
        0,
        ["fit", "train"],
      ],
      ["safe", "Safety check", "Start", "2027-02-18", "2027-02-19", 0, "trial"],
      ["first", "First shift", "Start", "2027-02-22", "2027-02-22", 0, "safe"],
    ] as const
  ).map(([id, name, stream, start, end, done, after]) => ({
    id,
    name,
    stream,
    start,
    end,
    done,
    after: typeof after === "object" ? [...after] : after,
  }));
  const hall = tasks.slice(0, 4);
  const others = [
    ...tasks.filter(({ id }) => ["dies", "fit", "hire", "train"].includes(id)),
    {
      id: "party",
      name: "Celebrate",
      stream: "",
      start: "",
      end: "",
      done: 0,
      after: "train",
    },
  ];
  const night = [
    ["Stop the line", "2026-12-14T22:00", "2026-12-14T22:30", 1],
    ["Change the pump", "2026-12-14T22:30", "2026-12-15T02:00", 0.4],
    ["Fill the oil", "2026-12-15T02:00", "2026-12-15T03:15", 0],
    ["Start the line", "2026-12-15T04:00", "2026-12-15T04:00", 0],
  ].map(([name, start, end, done], i) => ({
    name,
    start,
    end,
    done: Number(done),
    after: i > 0 ? i - 1 : null,
  }));
  const reads = {
    id: "id",
    label: "name",
    start: "start",
    end: "end",
    dependsOn: "after",
    locale: "en-US",
  } as const;
  const today = "2026-12-14";
  const owned = tasks.slice(0, 8).map((task, i) => ({
    ...task,
    owner: i === 2 ? "" : ["Kofi Mensah", "Hanna Lindqvist"][i % 2],
    cost: (i + 1) * 1250,
    site: "Porto, hall 3",
  }));
  const columns = [
    { key: "owner", header: "Owner", place: "start" },
    { key: "cost", header: "Cost", align: "end" },
  ] as const;
  const manyColumns = [
    ...columns,
    { key: "site", header: "Site" },
    { key: "stream", header: "Stream" },
    { key: "start", header: "Starts" },
    { key: "end", header: "Ends", align: "end" },
  ] as const;
  const closed = [
    { from: "2026-12-24", to: "2027-01-01", label: "Plant closed" },
    { from: "2026-11-07", to: "2026-11-08" },
    { from: "2026-11-14", to: "2026-11-15" },
  ];
  let selected: string | number | null = "power";
</script>

<main>
  <GanttChart
    {...reads}
    data={tasks}
    group="stream"
    progress="done"
    {today}
    title="Plan"
    subtitle="First shift on February 22"
    toolbar
    data-testid="plan"
  />
  <div class="third">
    <GanttChart
      {...reads}
      data={hall}
      group="stream"
      progress="done"
      {today}
      selectable
      bind:selected
      title="Selected"
      data-testid="selected"
    />
    <GanttChart
      {...reads}
      data={hall}
      group="stream"
      title="Without progress"
      data-testid="plain"
    />
    <GanttChart
      {...reads}
      data={others}
      progress="done"
      {today}
      title="Without groups"
      data-testid="groupless"
    />
  </div>
  <GanttChart
    {...reads}
    data={tasks}
    group="stream"
    progress="done"
    {today}
    highlight={["power", "floor", "Start"]}
    title="Highlighted"
    data-testid="highlight"
  />
  <GanttChart
    data={night}
    label="name"
    start="start"
    end="end"
    progress="done"
    dependsOn="after"
    today="2026-12-15T01:00"
    words={{ today: "Now" }}
    locale="en-US"
    title="One night"
    data-testid="night"
  />
  <GanttChart
    {...reads}
    data={tasks}
    group="stream"
    progress="done"
    {today}
    domain={["2026-12-07", "2027-01-18"]}
    title="Six weeks"
    data-testid="weeks"
  />
  <GanttChart
    {...reads}
    data={[
      {
        id: "a",
        name: "איסוף",
        start: "2026-12-01",
        end: "2026-12-12",
        done: 0.4,
      },
      {
        id: "b",
        name: "משלוח",
        start: "2026-12-05",
        end: "2026-12-20",
        done: 0,
        after: "a",
      },
    ]}
    progress="done"
    {today}
    title="One long and late task"
    data-testid="long"
  />
  <GanttChart
    {...reads}
    data={owned}
    group="stream"
    progress="done"
    {today}
    {columns}
    {closed}
    title="With columns"
    data-testid="columns"
  />
  <div class="scrolls">
    <GanttChart
      {...reads}
      data={owned}
      progress="done"
      {today}
      columns={manyColumns}
      {closed}
      selectable
      title="More columns than fit"
      data-testid="many"
    >
      <svelte:fragment slot="cell" let:column let:formattedValue>
        {#if column.key === "site"}
          <Tag size="sm">{formattedValue}</Tag>
        {:else}
          {formattedValue}
        {/if}
      </svelte:fragment>
    </GanttChart>
  </div>
  <div class="third">
    <GanttChart {...reads} title="Loading" loading />
    <GanttChart {...reads} title="Empty" emptyText="No tasks yet" />
    <GanttChart {...reads} title="Failed" error />
  </div>
</main>

<style>
  main {
    display: grid;
    padding: 1rem;
    gap: 2.5rem;
  }

  .third {
    display: grid;
    align-items: start;
    gap: 2.5rem;
    grid-template-columns: repeat(auto-fit, minmax(min(20rem, 100%), 1fr));
  }

  .scrolls {
    max-inline-size: 43.75rem;
  }

  main > :global(*) {
    min-inline-size: 0;
  }
</style>
