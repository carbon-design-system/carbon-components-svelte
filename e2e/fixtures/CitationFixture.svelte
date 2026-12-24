<script lang="ts">
  import { Citation, Link } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  if (params.has("rtl")) document.documentElement.dir = "rtl";

  const details: Record<number, { title: string; quote: string }> = {
    1: {
      title: "Events of watsonx-prod",
      quote: "02:14 worker-fra-03: Container granite-inference was OOMKilled.",
    },
    2: {
      title: "Runbook: granite-inference",
      quote:
        "The memory limit is 8 GiB per pod. Ask the platform team before you raise it.",
    },
    3: {
      title: "Resource limits of containers",
      quote: "A container that uses more memory than its limit is stopped.",
    },
  };
  const labelText = (source: number) =>
    `Source ${source}, ${details[source].title}`;

  let active: number | null = null;
</script>

<div style="max-width: 42rem; padding: 1rem">
  <p data-testid="text" style="font-size: 1rem; line-height: 1.5">
    <Citation sources={[1]} {labelText} bind:active data-testid="first">
      Both restarts last night were out-of-memory kills.
      <svelte:fragment slot="card" let:source>
        <strong>{details[source].title}</strong>
        <p>{details[source].quote}</p>
      </svelte:fragment>
    </Citation>
    <Citation sources={[2, 3]} {labelText} bind:active data-testid="second">
      A pod may use 8 GiB, and is stopped as soon as it needs more.
      <svelte:fragment slot="card" let:source>
        <strong>{details[source].title}</strong>
        <p>{details[source].quote}</p>
        <Link href="#source-{source}">Open</Link>
      </svelte:fragment>
    </Citation>
  </p>
  <button
    type="button"
    data-testid="list-3"
    on:mouseenter={() => (active = 3)}
    on:mouseleave={() => (active = null)}>Resource limits</button
  >
</div>
