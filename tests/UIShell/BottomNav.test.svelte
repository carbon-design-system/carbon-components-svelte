<script lang="ts">
  import BottomNav from "carbon-components-svelte/UIShell/BottomNav.svelte";
  import BottomNavLink from "carbon-components-svelte/UIShell/BottomNavLink.svelte";

  export let isSideNavOpen = false;
</script>

<BottomNav bind:isSideNavOpen>
  <BottomNavLink href="/" text="Overview" badge={0} />
  <BottomNavLink href="/instances" text="Instances" isSelected />
  <BottomNavLink
    href="/access"
    text="Access"
    badge={120}
    badgeDescription="120 open requests"
  />
  <BottomNavLink href="/invoices" text="Invoices" badge={3} />
</BottomNav>
<output>{isSideNavOpen ? "open" : "closed"}</output>
