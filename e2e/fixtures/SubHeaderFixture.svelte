<script lang="ts">
  import {
    ActionSet,
    BadgeIndicator,
    Breakpoint,
    Button,
    Content,
    DataTable,
    Header,
    HeaderNav,
    HeaderNavItem,
    HeaderNavMenu,
    InlineLoading,
    Link,
    MenuButton,
    MenuDivider,
    MenuItem,
    SearchMenu,
    SearchMenuGroup,
    SearchMenuItem,
    ShellBanner,
    SideNav,
    SideNavItems,
    SideNavLink,
    SubHeader,
    Tag,
  } from "carbon-components-svelte";
  import Checkmark from "carbon-components-svelte/icons/Checkmark.svelte";

  const params = new URLSearchParams(location.search);
  const has = (name: string) => params.has(name);

  if (has("dark-bar")) {
    for (const [name, value] of Object.entries({
      "bar-fill": "#161616",
      "bar-edge": "1px solid #393939",
      "header-text": "#f4f4f4",
      "header-text-quiet": "#c6c6c6",
      "header-mark": "#f1c21b",
      "header-line": "#393939",
      "header-hover": "#393939",
      "header-focus": "#f1c21b",
      "header-height": "40px",
    }))
      document.documentElement.style.setProperty(`--ccs-${name}`, value);
  }

  let page = params.get("page") ?? "lines";
  let version = 3;
  let switcherOpen = false;
  let last = "";

  const pages = [
    { id: "lines", text: "Lines", count: 240 },
    { id: "approval", text: "Approval" },
    { id: "deliveries", text: "Deliveries", count: 5 },
    { id: "history", text: "History" },
  ];
  const documents = [
    { id: "contract", text: "Contract 88-2041" },
    { id: "quote", text: "Quote, December 14" },
    { id: "certificates", text: "Test certificates", count: 12 },
  ];

  const rows = Array.from(
    { length: Number(params.get("rows") ?? 40) },
    (_, index) => ({
      id: String((index + 1) * 10),
      material: `10-40${723 - index * 7}`,
      description: ["Hexagon bolt M20 × 60", "Washer M12, A2", "Stud bolt M16"][
        index % 3
      ],
      amount: 1240.92 - index * 21.4,
    }),
  );
</script>

<Header companyName="Halberg" platformName="Purchasing">
  {#if !has("bare")}
    <HeaderNav links aria-label="Purchasing">
      <HeaderNavItem href="#requests" text="Requests" />
      <HeaderNavItem href="#orders" text="Orders" isSelected />
      <HeaderNavItem href="#suppliers" text="Suppliers" />
    </HeaderNav>
  {/if}
</Header>
{#if has("sidenav")}
  <SideNav isOpen={false}>
    <SideNavItems>
      <SideNavLink href="#orders" text="Orders" isSelected />
      <SideNavLink href="#suppliers" text="Suppliers" />
    </SideNavItems>
  </SideNav>
{/if}
<Content style={has("flush") ? "--ccs-content-padding: 0px" : undefined}>
  {#if has("banner")}
    <ShellBanner sticky data-testid="banner" title="Prices change on Monday." />
  {/if}
  <SubHeader
    data-testid="order"
    title={has("long")
      ? "Cooling water pumps for the Rostock extension, spring series"
      : "4500231902"}
    detail="Norvik Fasteners AS"
    loading={has("loading")}
    bind:switcherOpen
  >
    <Link slot="parent" href="#orders">Orders</Link>
    <SearchMenu
      slot="switcher"
      size="xl"
      portal={false}
      labelText="Find an order"
      hideLabel
      placeholder="Find an order"
      on:select={({ detail }) => (last = detail.value)}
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
      {#each pages as { id, text, count } (id)}
        <HeaderNavItem
          href="#{id}"
          {text}
          {count}
          isSelected={page === id}
          on:click={() => (page = id)}
        />
      {/each}
      <HeaderNavMenu text="Documents">
        {#each documents as { id, text, count } (id)}
          <HeaderNavItem
            href="#{id}"
            {text}
            {count}
            isSelected={page === id}
            on:click={() => (page = id)}
          />
        {/each}
      </HeaderNavMenu>
      {#if has("alerts")}
        <HeaderNavItem href="#alerts" text="Alerts" aria-label="Alerts, 3 new">
          <BadgeIndicator slot="badge" count={3} />
        </HeaderNavItem>
      {/if}
    </HeaderNav>
    <svelte:fragment slot="scope">
      {#if has("saving")}<InlineLoading description="Saving" />{/if}
      <MenuButton kind="ghost" labelText="Version {version}">
        {#each [3, 2, 1] as value}
          <MenuItem
            labelText="Version {value}"
            on:click={() => (version = value)}
          />
        {/each}
      </MenuButton>
    </svelte:fragment>
    <svelte:fragment slot="actions"
      ><Breakpoint let:size>
        <MenuButton
          iconOnly
          kind="ghost"
          intrinsicAlign="end"
          labelText="More actions"
        >
          <MenuItem labelText="Copy order" shortcutText="⌘D" />
          <MenuItem labelText="Export to Excel" shortcutText="⌘E" />
          <MenuDivider />
          <MenuItem labelText="Discard draft" kind="danger" />
        </MenuButton>
        {#if size !== "sm"}<Button>Fix all 17</Button>{/if}
      </Breakpoint></svelte:fragment
    >
  </SubHeader>
  {#if has("lower")}
    <SubHeader lower title="Morgenthal" data-testid="client">
      <HeaderNav aria-label="Morgenthal">
        <HeaderNavItem href="#today" text="Today" isSelected />
        <HeaderNavItem href="#houses" text="Houses" count={14} />
        <HeaderNavItem href="#agents" text="Agents" count={5} />
      </HeaderNav>
      <MenuButton
        slot="scope"
        kind="ghost"
        intrinsicAlign="end"
        labelText="Jan to Mar 2027"
      >
        <MenuItem labelText="Oct to Dec 2026" />
      </MenuButton>
    </SubHeader>
  {/if}

  <p data-testid="page">{page}</p>
  <p data-testid="last">{last}</p>
  <DataTable
    size="short"
    headers={[
      { key: "id", value: "Line" },
      { key: "description", value: "Description" },
      { key: "amount", value: "Amount", kind: "number" },
    ]}
    {rows}
  />
</Content>
{#if has("footer")}
  <Breakpoint let:size>
    {#if size === "sm"}
      <ActionSet sticky><Button>Fix all 17</Button></ActionSet>
    {/if}
  </Breakpoint>
{/if}
