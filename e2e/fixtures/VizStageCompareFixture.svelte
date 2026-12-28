<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { Stack, Tile } from "carbon-components-svelte";
  import { StageCompare } from "carbon-components-svelte/viz";

  const minutes = (value: number) => `${value} min`;
  const run = (
    label: string,
    names: ReadonlyArray<string>,
    values: ReadonlyArray<number>,
  ) => ({
    id: label,
    label,
    stages: names.map((name, i) => ({
      id: name,
      label: name,
      value: values[i],
    })),
  });

  const JOB = ["Make", "Ask", "Send", "Check", "Close"];
  const job = [
    run("Run 4", JOB, [47, 8, 48, 53, 2]),
    run("Run 5", JOB, [38, 3, 24, 55, 2]),
  ];
  const DOCK = ["Pick", "Pack", "Load"];
  const slower = [run("Mon", DOCK, [12, 30, 8]), run("Tue", DOCK, [12, 44, 8])];
  const same = [run("Tue", DOCK, [12, 44, 8]), run("Wed", DOCK, [12, 44, 8])];
  const other = [
    run("Before", ["Build", "Lint", "Deploy"], [30, 14, 20]),
    run("After", ["Build", "Scan", "Deploy"], [22, 18, 21]),
  ];

  let selected: string | undefined = "Check";
</script>

<main style="padding: 1rem;">
  <h1 class="bx--visually-hidden">Stages of two runs</h1>
  <Stack gap={7}>
    <StageCompare
      data={job}
      label="Time of the job"
      format={minutes}
      data-testid="job"
    />
    <StageCompare
      data={slower}
      label="Time at the dock"
      format={minutes}
      selectable
      data-testid="selectable"
    />
    <StageCompare
      data={job}
      label="Time of the job, to pick from"
      format={minutes}
      selectable
      bind:selected
    />
    <StageCompare data={same} label="The same time" format={minutes} />
    <Tile>
      <StageCompare
        data={other}
        label="Different stages"
        highlight={["Lint", "Scan"]}
        format={minutes}
      />
    </Tile>
    <StageCompare data={job} label="No color" highlight={[]} />
    <div style="max-width: 18rem;">
      <StageCompare data={job} label="In a narrow box" format={minutes} />
    </div>
    <StageCompare label="Loading" loading />
    <StageCompare label="Failed" error />
    <StageCompare label="Empty" data={job.slice(0, 1)} />
  </Stack>
</main>
