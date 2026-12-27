<svelte:options accessors />

<script lang="ts">
  import HeaderPanelDivider from "carbon-components-svelte/UIShell/HeaderPanelDivider.svelte";
  import HeaderPanelLink from "carbon-components-svelte/UIShell/HeaderPanelLink.svelte";
  import HeaderPanelLinks from "carbon-components-svelte/UIShell/HeaderPanelLinks.svelte";

  export let href: string | undefined = "#alpha";
  export let disableBeta = false;
</script>

<HeaderPanelLinks>
  <HeaderPanelLink {href}>Alpha</HeaderPanelLink>
  <HeaderPanelDivider>Group</HeaderPanelDivider>
  <HeaderPanelLink disabled={disableBeta}>Beta</HeaderPanelLink>
  <HeaderPanelLink href="#c">Gamma</HeaderPanelLink>
</HeaderPanelLinks>

<HeaderPanelLinks>
  <HeaderPanelLink href="#other">Other list</HeaderPanelLink>
</HeaderPanelLinks>
