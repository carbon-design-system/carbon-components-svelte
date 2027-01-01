<script lang="ts">
  import Button from "carbon-components-svelte/Button/Button.svelte";
  import EmptyState from "carbon-components-svelte/EmptyState/EmptyState.svelte";
  import Search from "carbon-components-svelte/Search/Search.svelte";
  import Folder from "carbon-icons-svelte/lib/Folder.svelte";

  const reports = ["Invoices by month", "Spend by service"];
  const kinds = [
    "error",
    "permission",
    "not-found",
    "no-data",
    "offline",
  ] as const;

  let query = "";
  let hasFailed = true;

  $: results = reports.filter((report) =>
    report.toLowerCase().includes(query.trim().toLowerCase()),
  );
</script>

<main>
  <h1>Workspace</h1>
  <h2>Projects</h2>
  <EmptyState
    titleText="Create your first project"
    subtitleText="Projects hold the files, comments and people for one piece of work."
  >
    <Folder slot="illustration" size={32} />
    <Button>Create project</Button>
    <Button kind="ghost">Import files</Button>
  </EmptyState>
  <h2>Billing</h2>
  <EmptyState titleText="You don't have access to Billing">
    <Folder slot="illustration" size={32} />
    <svelte:fragment slot="subtitleChildren">
      Ask a workspace admin, or <a href="#roles">read about roles</a>.
    </svelte:fragment>
  </EmptyState>
  <EmptyState
    size="sm"
    titleText="Your bag is empty"
    subtitleText="Items you add show up here."
  />
  <h2>Kinds</h2>
  {#each kinds as kind (kind)}
    <EmptyState {kind} data-testid="kind-{kind}">
      <Folder slot="illustration" size={32} />
    </EmptyState>
    <EmptyState {kind} size="sm" data-testid="kind-{kind}-sm" />
  {/each}
  <h2>Reports</h2>
  <Search bind:value={query} labelText="Search reports" />
  <ul>
    {#each results as report (report)}
      <li>{report}</li>
    {/each}
  </ul>
  <section aria-label="Usage">
    {#if hasFailed}
      <EmptyState
        kind="error"
        retryText="Load usage again"
        on:retry={() => (hasFailed = false)}
      />
    {:else}
      <a href="#usage">Usage by service</a>
    {/if}
  </section>
  <div role="status" data-testid="status">
    {#if results.length === 0}
      <EmptyState
        titleText="No results for “{query}”"
        subtitleText="Check the spelling, or try a shorter, broader term."
      >
        <Button kind="tertiary" on:click={() => (query = "")}>
          Clear search
        </Button>
      </EmptyState>
    {/if}
  </div>
</main>
