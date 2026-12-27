<script>
  import {
    Breakpoint,
    Button,
    Content,
    Header,
    HeaderNav,
    HeaderNavItem,
    HeaderNavMenu,
    Link,
    MenuButton,
    MenuDivider,
    MenuItem,
    SearchMenu,
    SearchMenuGroup,
    SearchMenuItem,
    SubHeader,
    Tag,
  } from "carbon-components-svelte";
  import Checkmark from "carbon-icons-svelte/lib/Checkmark.svelte";

  const pages = [
    { text: "Lines", count: 240 },
    { text: "Approval" },
    { text: "Deliveries", count: 5 },
    { text: "History" },
  ];

  let page = "Lines";
  let version = 3;
</script>

<Header companyName="Halberg" platformName="Purchasing" />

<Content>
  <SubHeader title="4500231902" detail="Norvik Fasteners AS">
    <Link slot="parent" href="#orders">Orders</Link>
    <SearchMenu
      slot="switcher"
      size="xl"
      portal={false}
      labelText="Find an order"
      hideLabel
      placeholder="Find an order"
    >
      <SearchMenuGroup label="Norvik Fasteners AS">
        <SearchMenuItem href="#4500231902" text="4500231902" icon={Checkmark} />
        <SearchMenuItem href="#4500229417" text="4500229417" />
      </SearchMenuGroup>
      <SearchMenuGroup label="Opened today">
        <SearchMenuItem href="#4500231877" text="4500231877" />
        <SearchMenuItem href="#4500231640" text="4500231640" />
      </SearchMenuGroup>
    </SearchMenu>
    <Tag slot="status" size="sm">Draft</Tag>

    <HeaderNav aria-label="Order 4500231902">
      {#each pages as { text, count } (text)}
        <HeaderNavItem
          href="#{text}"
          {text}
          {count}
          isSelected={page === text}
          on:click={() => (page = text)}
        />
      {/each}
      <HeaderNavMenu text="Documents">
        <HeaderNavItem href="#contract" text="Contract 88-2041" />
        <HeaderNavItem href="#certificates" text="Certificates" count={12} />
      </HeaderNavMenu>
    </HeaderNav>

    <MenuButton slot="scope" kind="ghost" labelText="Version {version}">
      {#each [3, 2, 1] as value (value)}
        <MenuItem
          labelText="Version {value}"
          on:click={() => (version = value)}
        />
      {/each}
    </MenuButton>
    <svelte:fragment slot="actions">
      <MenuButton iconOnly intrinsicAlign="end" labelText="More actions">
        <MenuItem labelText="Copy order" />
        <MenuItem labelText="Export to Excel" />
        <MenuDivider />
        <MenuItem kind="danger" labelText="Discard draft" />
      </MenuButton>
      <Breakpoint let:size>
        {#if size !== "sm"}<Button>Fix all 17</Button>{/if}
      </Breakpoint>
    </svelte:fragment>
  </SubHeader>

  <h2>{page}</h2>
  <div style="height: 150vh"></div>
</Content>
