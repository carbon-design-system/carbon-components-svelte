<script>
  import {
    ActionBar,
    ActionBarButton,
    ActionBarText,
    ProgressIndicator,
    ProgressStep,
  } from "carbon-components-svelte";
  import Pause from "carbon-icons-svelte/lib/Pause.svelte";
  import Undo from "carbon-icons-svelte/lib/Undo.svelte";

  const steps = [
    { id: "build", label: "Build", says: "1 min 14 s", complete: true },
    { id: "tests", label: "Tests", says: "321 passed", complete: true },
    { id: "scan", label: "Security scan", says: "38 s", complete: true },
    { id: "pods", label: "1 of 8 pods", says: "3 min left" },
    { id: "all", label: "All pods" },
  ];
  const currentIndex = 3;

  /** @type {string | undefined} */
  let shownId;

  $: shown = steps.find((step) => step.id === shownId) ?? steps[currentIndex];
</script>

<ActionBar flush labelText="Release">
  <ActionBarText grow><strong>ledger-writer 2.14.0</strong></ActionBarText>
  <ActionBarButton labelText="Pause" icon={Pause} />
  <ActionBarButton labelText="Roll back" icon={Undo} />
</ActionBar>
<ProgressIndicator
  flush
  {currentIndex}
  bind:shownId
  aria-label="Steps of the release"
>
  {#each steps as step (step.id)}
    <ProgressStep
      id={step.id}
      label={step.label}
      secondaryLabel={step.says}
      complete={step.complete}
    />
  {/each}
</ProgressIndicator>

<p>{shown.label}: {shown.says}</p>

<style>
  p {
    padding: 1rem;
  }
</style>
