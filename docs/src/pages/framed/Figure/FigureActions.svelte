<script>
  import {
    ActionBarButton,
    CodeSnippet,
    Figure,
  } from "carbon-components-svelte";
  import Download from "carbon-icons-svelte/lib/Download.svelte";
  import Share from "carbon-icons-svelte/lib/Share.svelte";

  const code = `replicas: 3
resources:
  limits:
    memory: 8Gi`;

  let last = "";
</script>

<Figure titleText="values.yaml" descriptionText={last} copyText={code}>
  <svelte:fragment slot="actions">
    <ActionBarButton
      icon={Download}
      labelText="Download"
      on:click={() => (last = "Downloaded")}
    />
    <ActionBarButton
      icon={Share}
      labelText="Share"
      on:click={() => (last = "Link copied")}
    />
  </svelte:fragment>
  <CodeSnippet type="multi" hideCopyButton {code} />
</Figure>
