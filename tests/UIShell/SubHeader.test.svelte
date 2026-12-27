<script lang="ts">
  import Link from "carbon-components-svelte/Link/Link.svelte";
  import SearchMenu from "carbon-components-svelte/SearchMenu/SearchMenu.svelte";
  import SearchMenuItem from "carbon-components-svelte/SearchMenu/SearchMenuItem.svelte";
  import HeaderNav from "carbon-components-svelte/UIShell/HeaderNav.svelte";
  import HeaderNavItem from "carbon-components-svelte/UIShell/HeaderNavItem.svelte";
  import SubHeader from "carbon-components-svelte/UIShell/SubHeader.svelte";

  export let onSelect: (value: string) => void = () => {};
  export let title = "4500231902";
  export let loading = false;
  export let style: string | undefined = undefined;

  let switcherOpen = false;
</script>

<SubHeader
  {title}
  {loading}
  {style}
  detail="Norvik Fasteners AS"
  data-testid="row"
  bind:switcherOpen
>
  <Link slot="parent" href="#orders">Orders</Link>
  <svelte:fragment slot="switcher">
    <SearchMenu
      portal={false}
      labelText="Find an order"
      on:select={({ detail }) => onSelect(detail.value)}
    >
      <SearchMenuItem text="4500231902" />
      <SearchMenuItem text="4500229417" />
      <SearchMenuItem text="4500231640" disabled />
    </SearchMenu>
    <Link href="#all">All open orders</Link>
    <button type="button" on:click={() => (switcherOpen = false)}>Done</button>
  </svelte:fragment>
  <HeaderNav aria-label="Order 4500231902">
    <HeaderNavItem href="#lines" text="Lines" count={240} isSelected />
    <HeaderNavItem href="#approval" text="Approval" />
  </HeaderNav>
</SubHeader>

<button type="button">After</button>
