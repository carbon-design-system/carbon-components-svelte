<script>
  import {
    CommandPalette,
    Content,
    Header,
    HeaderGlobalAction,
    HeaderUtilities,
    SkipToContent,
  } from "carbon-components-svelte";
  import Search from "carbon-icons-svelte/lib/Search.svelte";

  let open = false;
</script>

<Header companyName="IBM" platformName="Cloud">
  <svelte:fragment slot="skipToContent">
    <SkipToContent />
  </svelte:fragment>
  <HeaderUtilities>
    <HeaderGlobalAction
      iconDescription="Search"
      icon={Search}
      on:click={() => (open = true)}
    />
  </HeaderUtilities>
</Header>

<Content>
  <h1>Instances</h1>
</Content>

<CommandPalette
  bind:open
  shortcut="mod+k"
  placeholder="Pages"
  groups={[
    {
      id: "pages",
      label: "Pages",
      items: [
        { id: "instances", text: "Instances", href: "#instances" },
        { id: "databases", text: "Databases", href: "#databases" },
        { id: "invoices", text: "Invoices", href: "#invoices" },
      ],
    },
  ]}
/>
