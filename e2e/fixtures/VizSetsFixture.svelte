<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { UpSetPlot, WordCloudChart } from "carbon-components-svelte/viz";

  const reasons = [
    { id: "customs", label: "Customs" },
    { id: "carrier", label: "Carrier" },
    { id: "weather", label: "Weather" },
    { id: "packing", label: "Packed late" },
  ];
  const late = (
    [
      [["customs"], 214],
      [["carrier"], 172],
      [["customs", "carrier"], 131],
      [["packing"], 96],
      [["weather", "carrier"], 87],
      [["weather"], 64],
      [["packing", "carrier"], 52],
      [["customs", "packing"], 31],
      [["customs", "weather", "carrier"], 23],
      [["weather", "packing"], 7],
    ] as const
  ).flatMap(([why, count], i) =>
    Array.from({ length: count }, (_, n) => ({ id: `${i}-${n}`, why })),
  );
  const plot = {
    data: late,
    sets: reasons,
    membership: "why",
    headerLabels: { size: "Deliveries" },
  } as const;
  const skills = [
    "Forklift license",
    "Dangerous goods",
    "First aid",
    "Refrigeration",
    "Night shift",
    "English",
  ];
  const people = Array.from({ length: 180 }, (_, i) => ({
    skills: skills.filter((_skill, n) => (i * (n + 3)) % (n + 2) === 0),
  }));

  const words = Object.entries({
    Good: {
      "on time": 148,
      "well packed": 96,
      friendly: 74,
      fast: 118,
      "easy to reach": 41,
      careful: 33,
      clean: 24,
      helpful: 52,
    },
    Bad: {
      late: 131,
      "no notice": 88,
      "wrong address": 37,
      damaged: 63,
      "wet boxes": 29,
      "missing parts": 57,
      "no answer": 46,
      "twice delivered": 14,
      unlabeled: 21,
      "wrong dock": 26,
      "broken seal": 18,
    },
    Other: {
      customs: 71,
      invoice: 59,
      pallet: 44,
      ramp: 31,
      evening: 19,
      driver: 66,
      forklift: 23,
      tracking: 82,
      signature: 27,
    },
  }).flatMap(([tone, list]) =>
    Object.entries(list).map(([word, count]) => ({ tone, word, count })),
  );
  const cloud = {
    data: words,
    word: "word",
    value: "count",
    group: "tone",
    subtitle: "Words in 640 reviews",
  } as const;

  let selected: string | null = "customs+carrier";
  let presses = 0;
</script>

<main>
  <UpSetPlot {...plot} title="Late, by reason" toolbar data-testid="sets" />
  <UpSetPlot
    {...plot}
    title="Selected"
    selectable
    bind:selected
    on:select={() => (presses += 1)}
    data-testid="sets-selectable"
  />
  <UpSetPlot
    data={people}
    sets={skills.map((id) => ({ id }))}
    membership="skills"
    top={8}
    title="Skills on a shift"
    valueType="percent"
    size="sm"
    data-testid="sets-many"
  />
  <WordCloudChart
    {...cloud}
    title="What people write"
    toolbar
    data-testid="cloud"
  />
  <WordCloudChart
    {...cloud}
    title="A group hidden"
    hidden={["Other"]}
    selectable
    selected="late"
    data-testid="cloud-selected"
  />
  <WordCloudChart
    data={words}
    word="word"
    value="count"
    title="No room for all"
    height={160}
    data-testid="cloud-small"
  />
  <UpSetPlot {...plot} title="Loading" loading />
  <WordCloudChart {...cloud} data={[]} title="Empty" />
  <p data-testid="selected">{selected ?? "none"}, {presses}</p>
</main>

<style>
  main {
    display: grid;
    padding: 1rem;
    gap: 2rem 3rem;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 26rem), 1fr));
  }

  main > :global(*) {
    min-inline-size: 0;
  }
</style>
