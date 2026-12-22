<script lang="ts">
  import { Column, Grid, Row, Stack, Tag } from "carbon-components-svelte";
</script>

<div style="max-width: 600px">
  <Stack gap={5}>
    <Grid data-testid="grid" fullWidth>
      <Row>
        <Column>One</Column>
        <Column>Two</Column>
      </Row>
    </Grid>
    <Tag data-testid="tag">Report</Tag>
  </Stack>
</div>
