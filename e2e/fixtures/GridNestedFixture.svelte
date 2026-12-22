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
