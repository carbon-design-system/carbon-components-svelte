<script lang="ts">
  import { Box, Column, Row, Stack, Tag, Text } from "carbon-components-svelte";

  export let group: { id: string; label: string; rows: unknown[] };
</script>

<Row>
  <Column>
    <Box marginBottom={9}>
      <Stack gap={5}>
        <Stack orientation="horizontal" gap={3} align="center">
          <Text
            tag="h3"
            id={group.id}
            class="token-anchor"
            type="heading-03"
            color="primary"
          >
            {group.label}
          </Text>
          <Tag size="xs" type="gray">{group.rows.length}</Tag>
        </Stack>
        <slot />
      </Stack>
    </Box>
  </Column>
</Row>
