<script>
  import {
    Citation,
    Link,
    ListItem,
    OrderedList,
  } from "carbon-components-svelte";

  const titles = ["Events of watsonx-prod", "Runbook: granite-inference"];
  const labelText = (source) => `Source ${source}, ${titles[source - 1]}`;

  let active = null;
</script>

<p>
  <Citation sources={[1]} {labelText} bind:active>
    Both restarts last night were out-of-memory kills.
    <svelte:fragment slot="card" let:source
      >{titles[source - 1]}</svelte:fragment
    >
  </Citation>
  <Citation sources={[2]} {labelText} bind:active>
    A pod may use 8 GiB.
    <svelte:fragment slot="card" let:source
      >{titles[source - 1]}</svelte:fragment
    >
  </Citation>
</p>

<OrderedList style="margin-top: 1rem; margin-inline-start: 1.5rem">
  {#each titles as title, index (title)}
    <ListItem>
      <Link
        href="#source-{index + 1}"
        on:mouseenter={() => (active = index + 1)}
        on:mouseleave={() => (active = null)}
        on:focus={() => (active = index + 1)}
        on:blur={() => (active = null)}
      >
        {title}
      </Link>
    </ListItem>
  {/each}
</OrderedList>
