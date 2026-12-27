<script>
  import { Scheduler } from "carbon-components-svelte";

  // Minutes from the first midnight.
  const DAY = 1440;
  const at = (day, hour) => day * DAY + hour * 60;
  const days = [
    "Tue 22",
    "Wed 23",
    "Thu 24",
    "Fri 25",
    "Sat 26",
    "Sun 27",
    "Mon 28",
    "Tue 29",
  ];

  const spans = [
    { from: at(0, 7), to: at(0, 17) },
    { from: at(1, 7), to: at(1, 17) },
    { from: at(2, 7), to: at(2, 17) },
    { from: at(2, 17), to: at(6, 7), closed: true },
    { from: at(6, 7), to: at(6, 17) },
    { from: at(7, 7), to: at(7, 17) },
  ];

  const bays = [
    { id: 1, text: "Bay 1", detail: "Pit" },
    { id: 2, text: "Bay 2", detail: "Pit" },
    { id: 3, text: "Bay 3", detail: "Lift" },
  ];

  /** @type {{ id: string; row: string | number; from: number; to: number; text: string; movable?: boolean; deadline?: boolean; kind?: "active" }[]} */
  let jobs = [
    {
      id: "2240",
      row: 1,
      from: at(0, 13),
      to: at(0, 17),
      text: "2240",
      kind: "active",
    },
    {
      id: "1840",
      row: 1,
      from: at(1, 7),
      to: at(1, 16),
      text: "1840 Clutch",
      movable: true,
    },
    {
      id: "2411",
      row: 2,
      from: at(1, 7),
      to: at(1, 12),
      text: "2411 Brakes",
      movable: true,
      deadline: true,
    },
    {
      id: "2502",
      row: 2,
      from: at(1, 14),
      to: at(2, 12),
      text: "2502 Gearbox",
      movable: true,
    },
    {
      id: "1903",
      row: 3,
      from: at(0, 7),
      to: at(1, 12),
      text: "1903 Engine",
      kind: "active",
    },
    {
      id: "2107",
      row: 3,
      from: at(2, 13),
      to: at(6, 11),
      text: "2107 Axle",
      movable: true,
    },
  ];

  const dayOf = (time) => days[Math.floor(time / DAY)];

  function format(time) {
    const hour = String(Math.floor((time % DAY) / 60)).padStart(2, "0");
    return `${dayOf(time)}, ${hour}:${String(time % 60).padStart(2, "0")}`;
  }
</script>

<Scheduler
  size="lg"
  labelText="Workshop"
  rows={bays}
  items={jobs}
  {spans}
  step={60}
  tickWidth={96}
  {format}
  on:move={({ detail: { id, row, from, to } }) => {
    jobs = jobs.map((job) => (job.id === id ? { ...job, row, from, to } : job));
  }}
>
  <svelte:fragment slot="tick" let:time>{dayOf(time)}</svelte:fragment>
</Scheduler>
