<script lang="ts">
  import {
    Breakpoint,
    Button,
    Column,
    ContainedList,
    ContainedListItem,
    Content,
    Header,
    HeaderAction,
    HeaderNav,
    HeaderNavItem,
    HeaderPanelLink,
    HeaderPanelLinks,
    HeaderSideNavItems,
    HeaderUtilities,
    IconIndicator,
    PageHeader,
    ProfileMenu,
    ProfileMenuHeader,
    Row,
    SideNav,
    SideNavItems,
    SkipToContent,
    Text,
    UserAvatar,
  } from "carbon-components-svelte";
  import Switcher from "carbon-icons-svelte/lib/Switcher.svelte";
  import { tick } from "svelte";
  import { createAddress } from "../../../app-frame-address";
  import {
    freeRooms,
    me,
    roomBookings,
    roomPages,
  } from "../../../app-frame-samples";

  const now = "10:15";
  const inOneHour = "11:15";

  const address = createAddress();
  $: pageId = $address.get("page") ?? "today";
  $: page = roomPages.find(({ id }) => id === pageId);

  let isSideNavOpen = false;
  let size: "sm" | "md" | "lg" | "xlg" | "max" | undefined;
  // The header hides its links in a window this narrow.
  $: linksHidden = size === "sm" || size === "md";

  let bookedRooms: ReadonlyArray<string> = [];
  $: bookings = [
    ...freeRooms
      .filter(({ name }) => bookedRooms.includes(name))
      .map(({ name }) => ({
        from: now,
        to: inOneHour,
        title: "Booked just now",
        room: name,
        isNew: true,
      })),
    ...roomBookings.map((booking) => ({ ...booking, isNew: false })),
  ];

  // The button that was pressed is gone, so the focus moves to what took its
  // place, or to the title.
  async function book(room: string) {
    bookedRooms = [...bookedRooms, room];
    await tick();
    document.getElementById(`booked-${room}`)?.focus();
  }

  async function cancel(room: string) {
    bookedRooms = bookedRooms.filter((name) => name !== room);
    await tick();
    document.getElementById("page-title")?.focus();
  }
</script>

<Breakpoint bind:size />

<Header companyName="Ostmere" platformName="Rooms" href="?" bind:isSideNavOpen>
  <svelte:fragment slot="skipToContent"><SkipToContent /></svelte:fragment>
  <HeaderNav links aria-label="Ostmere Rooms">
    {#each roomPages as { id, text } (id)}
      <HeaderNavItem href="?page={id}" {text} isSelected={id === pageId} />
    {/each}
  </HeaderNav>
  <HeaderUtilities>
    <ProfileMenu>
      <UserAvatar slot="avatar" size="md" name={me} />
      <ProfileMenuHeader name={me} username="Finance, floor 2" text="">
        <UserAvatar slot="avatar" size="lg" name={me} />
      </ProfileMenuHeader>
    </ProfileMenu>
    <HeaderAction iconDescription="Apps" icon={Switcher} tooltipAlignment="end">
      <HeaderPanelLinks>
        <HeaderPanelLink href="/framed/AppFrame/Console" text="Cloud" />
        <HeaderPanelLink href="/framed/AppFrame/ServiceDesk" text="Desk" />
        <HeaderPanelLink href="?" text="Rooms" isSelected />
      </HeaderPanelLinks>
    </HeaderAction>
  </HeaderUtilities>
</Header>

{#if linksHidden}
  <SideNav bind:isOpen={isSideNavOpen} ariaLabel="Ostmere Rooms">
    <SideNavItems>
      <HeaderSideNavItems links>
        {#each roomPages as { id, text } (id)}
          <HeaderNavItem href="?page={id}" {text} isSelected={id === pageId} />
        {/each}
      </HeaderSideNavItems>
    </SideNavItems>
  </SideNav>
{/if}

<Content style="padding: 0">
  <PageHeader grid="full-width">
    <span slot="titleChildren" id="page-title" tabindex="-1">
      {page?.text ?? "No such page"}
    </span>
    <Row padding>
      {#if pageId === "today" || pageId === "my-bookings"}
        <Column sm={4} md={8} lg={8}>
          <ContainedList
            labelText={pageId === "today" ? "My bookings" : "Today"}
            size="xl"
          >
            {#each bookings as { from, to, title, room, isNew } (from + room)}
              <ContainedListItem>
                <div class="row">
                  <Text type="body-compact-01" color="secondary">
                    {from} to {to}
                  </Text>
                  <div>
                    <Text tag="div" type="heading-compact-01">{title}</Text>
                    <Text tag="div" type="body-compact-01" color="secondary"
                      >{room}</Text
                    >
                  </div>
                  {#if isNew}
                    <Button
                      kind="ghost"
                      size="field"
                      aria-label="Cancel {room}"
                      on:click={() => cancel(room)}
                    >
                      Cancel
                    </Button>
                  {/if}
                </div>
              </ContainedListItem>
            {/each}
          </ContainedList>
        </Column>
      {/if}
      {#if pageId === "today"}
        <Column sm={4} md={8} lg={8}>
          <ContainedList labelText="Free now" size="xl">
            {#each freeRooms as { name, about, until } (name)}
              <ContainedListItem>
                <div class="row">
                  <div>
                    <Text tag="div" type="heading-compact-01">{name}</Text>
                    <Text tag="div" type="body-compact-01" color="secondary"
                      >{about}, until {until}</Text
                    >
                  </div>
                  {#if bookedRooms.includes(name)}
                    <span id="booked-{name}" tabindex="-1">
                      <IconIndicator kind="succeeded" label="Booked" />
                    </span>
                  {:else}
                    <Button
                      kind="tertiary"
                      size="field"
                      aria-label="Book 1 hour in {name}"
                      on:click={() => book(name)}
                    >
                      Book 1 hour
                    </Button>
                  {/if}
                </div>
              </ContainedListItem>
            {/each}
          </ContainedList>
        </Column>
      {:else if pageId !== "my-bookings"}
        <Column>
          <Text tag="p">{page?.about ?? "The link may be old."}</Text>
        </Column>
      {/if}
    </Row>
  </PageHeader>
</Content>

<style>
  .row {
    display: flex;
    align-items: center;
    gap: 1rem;
  }

  .row > div {
    flex: 1;
  }

  .row > :global(:not(div)) {
    flex-shrink: 0;
    white-space: nowrap;
  }
</style>
