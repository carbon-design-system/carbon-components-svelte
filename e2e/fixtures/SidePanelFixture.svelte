<script lang="ts">
  import {
    Button,
    Header,
    SidePanel,
    TextInput,
  } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  const header = params.has("header");
  // `?no-close` hides the close button, so nothing sits in the header's
  // corner.
  const hideCloseButton = params.has("no-close");
  // `?size=sm` narrows the panel, which stacks its footer buttons.
  const size = params.get("size") === "sm" ? "sm" : undefined;
  let open = true;
  let width: number | undefined;
</script>

{#if header}
  <Header platformName="Cloud" />
{/if}
<p>Deployments</p>
<span data-testid="width">{width ?? ""}</span>
<SidePanel
  bind:open
  bind:width
  resizable
  includeOverlay
  {hideCloseButton}
  {size}
  currentStep={1}
  labelText="Production"
  titleText="Edit deployment"
  subtitleText="Changes apply on the next deploy."
>
  <TextInput labelText="Region" />
  <svelte:fragment slot="actions">
    <Button kind="secondary">Cancel</Button>
    <Button>Save</Button>
  </svelte:fragment>
</SidePanel>
