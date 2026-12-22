<script lang="ts">
  import {
    HeaderNavItem,
    ProgressIndicator,
    ProgressStep,
    SideNav,
    SideNavItems,
    SideNavLink,
    SideNavMenu,
    SideNavMenuItem,
  } from "carbon-components-svelte";
</script>

<!-- Controls with something drawn over an edge of their focus ring. -->
<div class="cases">
  <SideNav fixed isOpen aria-label="Main">
    <SideNavItems>
      <SideNavLink text="Current link" href="#link" isSelected />
      <SideNavMenu text="Closed menu">
        <SideNavMenuItem text="Hidden item" href="#hidden" isSelected />
      </SideNavMenu>
      <SideNavMenu text="Open menu" expanded>
        <SideNavMenuItem text="Current item" href="#item" isSelected />
      </SideNavMenu>
      <HeaderNavItem text="Header item" href="#header" isSelected />
    </SideNavItems>
  </SideNav>

  <ProgressIndicator>
    <ProgressStep label="Across current" />
    <ProgressStep label="Across next" />
  </ProgressIndicator>
  <ProgressIndicator vertical>
    <ProgressStep label="Down current" />
    <ProgressStep label="Down next" secondaryLabel="Optional" />
  </ProgressIndicator>
</div>

<style>
  .cases {
    display: grid;
    box-sizing: border-box;
    max-width: 30rem;
    padding: 1rem;
    gap: 1rem;
    grid-template-columns: minmax(0, 1fr);
    justify-items: start;
  }

  @media (min-width: 66rem) {
    .cases {
      margin-inline-start: 17rem;
    }
  }
</style>
