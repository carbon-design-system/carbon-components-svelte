<script>
  import {
    SearchMenu,
    SearchMenuGroup,
    SearchMenuItem,
  } from "carbon-components-svelte";
</script>

<SearchMenu labelText="Find an order" placeholder="Find an order">
  <SearchMenuGroup label="Norvik Fasteners AS">
    <SearchMenuItem
      text="4500231902"
      secondaryLabel="Spring series, 240 lines"
      endText="Draft"
      current
    />
    <SearchMenuItem
      text="4500229417"
      secondaryLabel="Flange bolts, 38 lines"
      endText="Sent"
    />
  </SearchMenuGroup>
  <SearchMenuGroup label="Opened today">
    <SearchMenuItem
      text="4500231877"
      secondaryLabel="Kessler Dichtungen, 12 lines"
      endText="Approval"
    />
    <SearchMenuItem
      text="4500231640"
      secondaryLabel="Ostsee Guss, 6 lines"
      endText="Sent"
    />
  </SearchMenuGroup>
</SearchMenu>
