<script>
  import {
    Checkbox,
    Content,
    Header,
    NotificationActionButton,
    ShellBanner,
    SkipToContent,
    Stack,
  } from "carbon-components-svelte";

  /** @type {Array<{ id: "staging" | "maintenance" | "incident", kind: "info" | "warning" | "error", title: string, subtitle?: string, dismissible?: boolean, href?: string }>} */
  const notices = [
    {
      id: "staging",
      kind: "info",
      title: "This is the staging environment.",
    },
    {
      id: "maintenance",
      kind: "warning",
      title: "Billing is read-only on Saturday.",
      subtitle: "From 02:00 to 04:00 UTC.",
      dismissible: true,
    },
    {
      id: "incident",
      kind: "error",
      title: "Frankfurt is slow since 08:55.",
      subtitle: "Backups wait until it is solved.",
      href: "#status",
    },
  ];

  let active = { staging: false, maintenance: true, incident: true };

  $: items = notices.filter((notice) => active[notice.id]);
</script>

<Header companyName="Acme" platformName="Admin">
  <svelte:fragment slot="skipToContent"><SkipToContent /></svelte:fragment>
</Header>

<ShellBanner placement="above-header" announce {items}>
  <svelte:fragment slot="actions" let:item>
    {#if item?.href}
      <NotificationActionButton href={item.href}
        >Status</NotificationActionButton
      >
    {/if}
  </svelte:fragment>
</ShellBanner>

<Content>
  <Stack gap={5}>
    <h1>More than one message</h1>
    <p>The worst shows first. The button opens the others below it.</p>
    {#each notices as notice (notice.id)}
      <Checkbox labelText={notice.title} bind:checked={active[notice.id]} />
    {/each}
  </Stack>
</Content>
