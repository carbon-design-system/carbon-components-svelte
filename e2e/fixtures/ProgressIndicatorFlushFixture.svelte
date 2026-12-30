<script lang="ts">
  import { ProgressIndicator, ProgressStep } from "carbon-components-svelte";

  type Step = {
    id: string;
    label: string;
    says?: string;
    complete?: boolean;
    invalid?: boolean;
  };

  const params = new URLSearchParams(location.search);
  if (params.has("rtl")) document.documentElement.dir = "rtl";
  const sizes = params.has("sizes")
    ? (["xl", "sm"] as const)
    : ([params.has("sm") ? "sm" : "xl"] as const);
  const vertical = params.has("vertical");
  const invalid = params.has("invalid");
  const done = params.has("done");

  const steps: Step[] = [
    { id: "build", label: "Build", says: "1 min 14 s", complete: true },
    { id: "tests", label: "Tests", says: "321 passed", complete: true },
    { id: "scan", label: "Security scan", says: "38 s", complete: true },
    {
      id: "drill",
      label: "Failover drill",
      says: "Pause of 3.4 s",
      complete: true,
    },
    {
      id: "pods",
      label: "1 of 8 pods",
      says: invalid ? "Stopped" : "3 min left",
      complete: done,
      invalid,
    },
    { id: "all", label: "All pods", complete: done },
  ];
  let shownId = params.get("shown") ?? undefined;
</script>

<div class="page">
  {#each sizes as size (size)}
    <ProgressIndicator
      flush
      {size}
      {vertical}
      currentIndex={done ? 5 : 4}
      bind:shownId
      aria-label="Steps of the release, {size}"
    >
      {#each steps as step (step.id)}
        <ProgressStep
          id="{step.id}{size === 'sm' && sizes.length > 1 ? '-sm' : ''}"
          label={step.label}
          secondaryLabel={step.says}
          complete={step.complete}
          invalid={step.invalid}
        />
      {/each}
    </ProgressIndicator>
  {/each}
  <p data-testid="shown">{shownId ?? "the current step"}</p>
</div>

<style>
  .page {
    display: grid;
    gap: 1rem;
    grid-template-columns: minmax(0, 1fr);
  }
</style>
