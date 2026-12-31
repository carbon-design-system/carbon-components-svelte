<script>
  import { NumberInput, Stack, Text } from "carbon-components-svelte";

  let limits = [5, 8, 12];
</script>

<Stack gap={5}>
  <NumberInput
    labelText="Limit of three charts"
    suffix="s"
    scrubbable
    value={limits[0]}
    mixed={limits.some((limit) => limit !== limits[0])}
    on:change={(e) => {
      limits = limits.map(() => e.detail);
    }}
    on:adjust={(e) => {
      limits = limits.map((limit) => Math.max(0, limit + e.detail.by));
    }}
  />
  <Text>{limits.map((limit) => `${limit} s`).join(", ")}</Text>
</Stack>
