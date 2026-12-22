<script lang="ts">
  import { Column, Grid, Row } from "carbon-components-svelte";
</script>

<Grid>
  <Row padding>
    <Column data-testid="row-outer">
      Outer
      <Row>
        <Column data-testid="row-inner">Inner</Column>
        <Column>Inner</Column>
      </Row>
    </Column>
  </Row>
</Grid>

<Grid padding>
  <Row>
    <Column data-testid="grid-outer">
      Outer
      <Row>
        <Column data-testid="grid-inner">Inner</Column>
        <Column>Inner</Column>
      </Row>
    </Column>
  </Row>
</Grid>

<!-- A nested row reaches 16px past a row without gutters. -->
<div style="padding: 0 1rem">
  <Grid>
    <Row noGutter>
      <Column data-testid="gutter-outer">
        Outer
        <Row>
          <Column data-testid="gutter-inner">Inner</Column>
          <Column>Inner</Column>
        </Row>
      </Column>
    </Row>
  </Grid>
</div>
