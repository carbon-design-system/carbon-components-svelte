<script lang="ts">
  import Content from "carbon-components-svelte/UIShell/Content.svelte";
  import Header from "carbon-components-svelte/UIShell/Header.svelte";
  import SideNav from "carbon-components-svelte/UIShell/SideNav.svelte";

  export let immersive = true;
  export let sideNav = true;
  export let rail = false;
</script>

<Header platformName="Cloud" {immersive} />
{#if sideNav}
  <SideNav isOpen {rail} ariaLabel="Side navigation" />
{/if}
<Content>
  <p>Billing</p>
</Content>
