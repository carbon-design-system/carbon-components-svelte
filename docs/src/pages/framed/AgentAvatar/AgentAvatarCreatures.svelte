<script lang="ts">
  import { AgentAvatar, Stack, Text } from "carbon-components-svelte";

  const rows = Array.from({ length: 7 }, (_, row) =>
    Array.from({ length: 5 }, (_, column) => row * 5 + column),
  );
</script>

<Stack gap={5}>
  {#each rows as row (row[0])}
    <Stack orientation="horizontal" gap={7}>
      {#each row as creature (creature)}
        <Stack gap={2} align="center">
          <AgentAvatar
            size="lg"
            name="Creature {creature}"
            {creature}
            backgroundColor="blue"
          />
          <Text type="label-01" aria-hidden="true">{creature}</Text>
        </Stack>
      {/each}
    </Stack>
  {/each}
</Stack>
