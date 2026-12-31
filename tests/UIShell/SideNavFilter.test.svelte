<script lang="ts">
  import SideNav from "carbon-components-svelte/UIShell/SideNav.svelte";
  import SideNavFilter from "carbon-components-svelte/UIShell/SideNavFilter.svelte";
  import SideNavItems from "carbon-components-svelte/UIShell/SideNavItems.svelte";
  import SideNavLink from "carbon-components-svelte/UIShell/SideNavLink.svelte";
  import SideNavMenu from "carbon-components-svelte/UIShell/SideNavMenu.svelte";
  import SideNavMenuItem from "carbon-components-svelte/UIShell/SideNavMenuItem.svelte";

  export let value = "";
  export let extra = false;
  export let onOpen: (event: MouseEvent) => void = () => {};
</script>

<SideNav isOpen ariaLabel="Pages">
  <SideNavFilter bind:value>
    <SideNavItems>
      <SideNavLink href="#overview" on:click={onOpen}>
        Overview <em>new</em>
      </SideNavLink>
      <SideNavMenu text="Compute" expanded>
        <SideNavMenuItem href="#images" text="Images" isSelected />
      </SideNavMenu>
      <SideNavMenu text="Data">
        <SideNavMenuItem href="#volumes" text="Volumes" />
        <SideNavMenu text="Databases">
          <SideNavMenuItem
            href="#backups"
            text="Backups"
            on:click={(event) => {
              event.preventDefault();
              onOpen(event);
            }}
          />
        </SideNavMenu>
        {#if extra}
          <SideNavMenuItem href="#backup-plans" text="Backup plans" />
        {/if}
      </SideNavMenu>
    </SideNavItems>
  </SideNavFilter>
</SideNav>
