<script lang="ts">
  import {
    Button,
    ProgressIndicator,
    ProgressStep,
  } from "carbon-components-svelte";

  let currentIndex = 0;
</script>

<div data-testid="current-index" data-current={currentIndex}>
  <ProgressIndicator data-testid="progress-indicator" bind:currentIndex>
    <ProgressStep label="First step" description="Step 1" complete={true} />
    <ProgressStep label="Second step" description="Step 2" complete={true} />
    <ProgressStep label="Third step" description="Step 3" complete={true} />
    <ProgressStep label="Fourth step" description="Step 4" complete={true} />
  </ProgressIndicator>
</div>

<div data-testid="progress-indicator-narrow" style:width="300px">
  <ProgressIndicator spaceEqually preventChangeOnClick>
    <ProgressStep label="Workspace" description="Step 1" />
    <ProgressStep label="Team members" description="Step 2" />
    <ProgressStep label="Billing plan" description="Step 3" />
    <ProgressStep label="Review" description="Step 4" />
  </ProgressIndicator>
</div>

<ProgressIndicator
  data-testid="progress-indicator-vertical"
  vertical
  currentIndex={1}
>
  <ProgressStep complete label="Read sources" secondaryLabel="1 min 12 s" />
  <ProgressStep label="Join and convert" secondaryLabel="Running" />
</ProgressIndicator>

<ProgressIndicator data-testid="progress-indicator-horizontal-secondary">
  <ProgressStep complete label="Step 1" secondaryLabel="Optional label" />
  <ProgressStep
    label="Step 2"
    secondaryLabel="A longer second line that wraps"
  />
</ProgressIndicator>
<Button size="small">Next</Button>
