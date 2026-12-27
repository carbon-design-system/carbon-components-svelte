<script lang="ts">
  import {
    DatePicker,
    DatePickerInput,
    Dropdown,
    MenuButton,
    MenuItem,
    OverflowMenu,
    OverflowMenuItem,
    Popover,
    SearchMenu,
    SearchMenuItem,
    ToastNotification,
  } from "carbon-components-svelte";

  // `?plain` leaves the tokens out.
  const isPlain = new URLSearchParams(location.search).has("plain");
  if (!isPlain) document.documentElement.classList.add("overlay-tokens");

  const items = [
    { id: "3", text: "Version 3" },
    { id: "2", text: "Version 2" },
    { id: "1", text: "Version 1" },
  ];
</script>

<div class="page">
  {#each ["bottom", "top"] as const as direction (direction)}
    <div class="row">
      <div data-testid="in-place-{direction}">
        <Dropdown
          open
          labelText="In place"
          selectedId="3"
          {items}
          {direction}
          portalMenu={false}
        />
      </div>
      <div data-testid="portal-{direction}">
        <Dropdown
          open
          labelText="In a portal"
          selectedId="3"
          {items}
          {direction}
          portalMenu
        />
      </div>
      <div data-testid="menu-button-{direction}">
        <MenuButton open labelText="Versions" kind="tertiary" {direction}>
          <MenuItem labelText="Version 2" />
          <MenuItem labelText="Version 1" />
        </MenuButton>
      </div>
      <div data-testid="overflow-{direction}">
        <OverflowMenu open {direction} portalMenu={false}>
          <OverflowMenuItem text="Rename" />
          <OverflowMenuItem text="Delete" />
        </OverflowMenu>
      </div>
      <div data-testid="overflow-portal-{direction}">
        <OverflowMenu open {direction} portalMenu>
          <OverflowMenuItem text="Rename" />
          <OverflowMenuItem text="Delete" />
        </OverflowMenu>
      </div>
      <div data-testid="search-{direction}">
        <SearchMenu open labelText="Find a version" {direction}>
          <SearchMenuItem value="Version 2" />
          <SearchMenuItem value="Version 1" />
        </SearchMenu>
      </div>
    </div>
  {/each}
  <div class="row">
    <div class="anchor" data-testid="popover">
      <span>Shipped on Friday</span>
      <Popover open caret align="bottom-left">
        <div class="note">Three files changed since.</div>
      </Popover>
    </div>
    <ToastNotification
      kind="success"
      title="Version 3 shipped"
      subtitle="To every region"
    />
    <div data-testid="date">
      <DatePicker datePickerType="single" value="06/12/2026">
        <DatePickerInput labelText="Ship date" placeholder="mm/dd/yyyy" />
      </DatePicker>
    </div>
  </div>
</div>

<style>
  :global(.overlay-tokens) {
    --ccs-shadow-overlay:
      0 0 0 1px var(--cds-border-subtle),
      0 0.75rem 1.5rem -0.5rem rgb(0 0 0 / 0.35);
    --ccs-overlay-fill: linear-gradient(
      var(--cds-layer-01),
      var(--cds-background)
    );
    --ccs-overlay-gap: 0.25rem;
    --ccs-radius-overlay: 0.5rem;
    --ccs-radius-control: 0.5rem;
  }

  .page {
    display: grid;
    padding-block: 1rem 22rem;
    gap: 16rem;
  }

  .row {
    display: grid;
    align-items: end;
    gap: 1rem;
    grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  }

  .anchor {
    position: relative;
    width: max-content;
  }

  .note {
    padding: 1rem;
  }
</style>
