<script lang="ts">
  import { Button, ButtonSet, Stack } from "carbon-components-svelte";
  import { ThresholdSlider } from "carbon-components-svelte/viz";

  const counts = [
    2, 1, 3, 2, 4, 3, 5, 6, 5, 8, 9, 12, 11, 15, 18, 24, 31, 42, 55, 70,
  ];
  const bins = counts.map((count, i) => ({
    x0: 60 + i * 2,
    x1: 62 + i * 2,
    count,
  }));
  const mistakes = [
    { x: 73, text: "Pankki Aura, from Feb 1" },
    { x: 91, text: "Inntal Bank, only for loans" },
    { x: 97, text: "Savska Banka, from Jan 1" },
  ];
  const inUse = 90;

  let limit = 96;

  $: alone = bins
    .filter((bin) => bin.x0 >= limit)
    .reduce((sum, bin) => sum + bin.count, 0);
  $: wrong = mistakes.filter((mistake) => mistake.x >= limit).length;
</script>

<Stack gap={5}>
  <ThresholdSlider
    labelText="The agent acts alone from"
    {bins}
    marks={mistakes}
    from={inUse}
    format={(value) => (value === 100 ? "Never" : `${value}%`)}
    ticks={[60, 80, 100]}
    bind:value={limit}
  />
  <p>{alone} repairs last month without a person, {wrong} of them wrong.</p>
  <ButtonSet>
    <Button
      kind="secondary"
      disabled={limit === inUse}
      on:click={() => (limit = inUse)}
    >
      Reset
    </Button>
    <Button disabled={limit === inUse}>Use from tonight</Button>
  </ButtonSet>
</Stack>
