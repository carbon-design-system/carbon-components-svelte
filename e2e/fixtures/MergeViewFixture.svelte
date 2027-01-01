<script lang="ts">
  import { Button, ButtonSet, MergeView } from "carbon-components-svelte";
  import { tokenize } from "carbon-components-svelte/syntax";
  import "carbon-components-svelte/css/syntax-tokens.css";
  import "carbon-components-svelte/css/syntax.css";
  import {
    base,
    calm,
    current,
    incoming,
  } from "../../tests/MergeView/source.js";

  const query = new URLSearchParams(location.search);
  const texts = query.has("calm") ? calm : { current, incoming };
  const branch = query.has("long")
    ? "release/2.4-hotfix-settlement-window"
    : "release/2.4";

  let result = "";
  let openCount = 0;
</script>

<h1>Merge release/2.4</h1>
{#if query.has("files")}
  {#each ["pilots.yaml", "tugs.yaml"] as fileName (fileName)}
    <MergeView
      {fileName}
      {base}
      current={{ text: texts.current, name: branch }}
      incoming={{ text: texts.incoming, name: "Mei Tanaka" }}
      language="yaml"
      style="margin-block: 1.5rem"
    />
  {/each}
{/if}
<MergeView
  fileName="payment-search.yaml"
  {base}
  current={{ text: texts.current, name: branch }}
  incoming={{ text: texts.incoming, name: "Mei Tanaka" }}
  highlight={query.has("color") ? tokenize : undefined}
  language="yaml"
  bind:result
  bind:openCount
  style="margin-block: 1.5rem"
/>
<ButtonSet>
  <Button kind="secondary">Cancel</Button>
  <Button disabled={openCount > 0} data-result={result}>Merge</Button>
</ButtonSet>
