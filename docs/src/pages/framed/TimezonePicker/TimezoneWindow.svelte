<script>
  const HOUR = 60 * 60 * 1000;
  const start = new Date("2026-12-14T08:00:00Z");
  const end = new Date("2026-12-14T10:00:00Z");
  const places = [
    { city: "Frankfurt", timeZone: "Europe/Berlin" },
    { city: "Dallas", timeZone: "America/Chicago" },
    { city: "Tokyo", timeZone: "Asia/Tokyo" },
  ];

  // 18 hours, from 9 hours before the window.
  const hours = Array.from(
    { length: 18 },
    (_, index) => new Date(start.getTime() + (index - 9) * HOUR),
  );

  function format(date, timeZone, options) {
    return new Intl.DateTimeFormat("en", { timeZone, ...options }).format(date);
  }

  function hourOf(date, timeZone) {
    return Number(
      format(date, timeZone, { hour: "numeric", hourCycle: "h23" }),
    );
  }

  function isWorkingHour(date, timeZone) {
    const hour = hourOf(date, timeZone);
    const weekday = format(date, timeZone, { weekday: "short" });
    return hour >= 9 && hour < 18 && weekday !== "Sat" && weekday !== "Sun";
  }

  const rows = places.map(({ city, timeZone }) => ({
    city,
    offset: new Intl.DateTimeFormat("en", {
      timeZone,
      timeZoneName: "shortOffset",
    })
      .formatToParts(start)
      .find((part) => part.type === "timeZoneName")
      .value.replace("GMT", "UTC"),
    day: format(start, timeZone, {
      weekday: "short",
      month: "short",
      day: "numeric",
    }),
    time: [start, end]
      .map((date) => format(date, timeZone, { timeStyle: "short" }))
      .join(" – "),
    working: hours.some(
      (date) => date >= start && date < end && isWorkingHour(date, timeZone),
    ),
    hours: hours.map((date, index) => ({
      id: date.getTime(),
      label: index % 3 === 0 ? format(date, timeZone, { hour: "numeric" }) : "",
      working: isWorkingHour(date, timeZone),
      inWindow: date >= start && date < end,
    })),
  }));
</script>

<ul>
  {#each rows as row (row.city)}
    <li>
      <div>
        <strong>{row.city}</strong>
        <small>{row.offset}</small>
      </div>
      <div class="hours" aria-hidden="true">
        {#each row.hours as hour (hour.id)}
          <span class:working={hour.working} class:window={hour.inWindow}
            >{hour.label}</span
          >
        {/each}
      </div>
      <div>
        {row.time}
        <small>{row.day}{row.working ? ", working hours" : ""}</small>
      </div>
    </li>
  {/each}
</ul>

<style>
  li {
    display: grid;
    align-items: center;
    border-block-end: 1px solid var(--cds-border-subtle);
    gap: 1rem;
    grid-template-columns: 6rem minmax(0, 1fr) 13rem;
    padding-block: 0.75rem;
  }

  .hours {
    display: grid;
    grid-template-columns: repeat(18, 1fr);
  }

  span {
    border-block-end: 0.5rem solid var(--cds-layer);
    block-size: 2rem;
    color: var(--cds-text-secondary);
    font-size: 0.75rem;
    line-height: 1rem;
    white-space: nowrap;
  }

  strong {
    font-weight: 600;
  }

  .working {
    border-color: var(--cds-border-strong);
  }

  .window {
    background: var(--cds-highlight);
  }

  small {
    display: block;
    color: var(--cds-text-secondary);
    font-size: 0.75rem;
    line-height: 1rem;
  }

  @media (max-width: 42rem) {
    li {
      grid-template-columns: 1fr;
    }
  }
</style>
