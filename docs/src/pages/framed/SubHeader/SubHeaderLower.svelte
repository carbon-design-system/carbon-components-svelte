<script>
  import {
    Content,
    Header,
    HeaderNav,
    HeaderNavItem,
    MenuButton,
    MenuItem,
    SubHeader,
  } from "carbon-components-svelte";
</script>

<Header companyName="Halberg" platformName="Property" />

<Content>
  <SubHeader lower title="Morgenthal">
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
      <MenuItem labelText="Jul to Sep 2026" />
    </MenuButton>
  </SubHeader>

  <h2>Today</h2>
  <p>Three viewings, and two contracts to sign.</p>
</Content>
