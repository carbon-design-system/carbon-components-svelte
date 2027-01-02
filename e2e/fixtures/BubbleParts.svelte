<script lang="ts">
  import {
    BigNumber,
    CodeSnippet,
    CopyText,
    DescriptionList,
    DescriptionListItem,
    FormHelperText,
    FormLabel,
    IconIndicator,
    InlineLoading,
    ListItem,
    Meter,
    ProgressBar,
    SavingStatus,
    ShapeIndicator,
    StarRating,
    StructuredList,
    StructuredListBody,
    StructuredListCell,
    StructuredListHead,
    StructuredListRow,
    Tile,
    TooltipDefinition,
    UnorderedList,
    ValueChange,
  } from "carbon-components-svelte";
</script>

<div data-testid="parts">
  <IconIndicator kind="failed" label="Failed" />
  <ShapeIndicator kind="critical" label="Critical" />
  <InlineLoading status="error" description="No answer" />
  <SavingStatus status="saved" />
  <ValueChange from="4" to="9" />
  <UnorderedList><ListItem>Two days</ListItem></UnorderedList>
  <DescriptionList>
    <DescriptionListItem term="Region">Madrid</DescriptionListItem>
  </DescriptionList>
  <BigNumber labelText="Runs" value={28} />
  <ProgressBar value={28} labelText="Done" helperText="28 of 30" />
  <Meter value={40} labelText="Disk" helperText="40 of 100 GB" />
  <FormLabel>Owner</FormLabel>
  <FormHelperText>The team on call</FormHelperText>
  <TooltipDefinition tooltipText="Service level">SLO</TooltipDefinition>
  <StructuredList>
    <StructuredListHead>
      <StructuredListRow head>
        <StructuredListCell head>Job</StructuredListCell>
      </StructuredListRow>
    </StructuredListHead>
    <StructuredListBody>
      <StructuredListRow>
        <StructuredListCell>Settlement</StructuredListCell>
      </StructuredListRow>
    </StructuredListBody>
  </StructuredList>
  <StarRating readonly value={3.5} legendText="Rating">3.5</StarRating>
  <CopyText text="a1b2c3" />
</div>

<div data-testid="filled">
  <Tile>
    Since Friday
    <UnorderedList><ListItem>December 31</ListItem></UnorderedList>
  </Tile>
  <CodeSnippet code="npm run settle" />
</div>
