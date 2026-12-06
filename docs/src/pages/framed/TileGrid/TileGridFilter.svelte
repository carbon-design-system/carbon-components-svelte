<script>
  import { Search, Stack, Text, TileGrid } from "carbon-components-svelte";
  import Api from "carbon-icons-svelte/lib/Api.svelte";
  import Chat from "carbon-icons-svelte/lib/Chat.svelte";
  import Code from "carbon-icons-svelte/lib/Code.svelte";
  import Dashboard from "carbon-icons-svelte/lib/Dashboard.svelte";
  import DataBase from "carbon-icons-svelte/lib/DataBase.svelte";
  import Deploy from "carbon-icons-svelte/lib/Deploy.svelte";
  import Email from "carbon-icons-svelte/lib/Email.svelte";
  import Security from "carbon-icons-svelte/lib/Security.svelte";

  const templates = [
    { id: "rest-api", text: "REST API service", icon: Api },
    { id: "support-bot", text: "Support chatbot", icon: Chat },
    { id: "web-app", text: "Web application", icon: Code },
    { id: "ops-dashboard", text: "Operations dashboard", icon: Dashboard },
    { id: "postgres", text: "PostgreSQL database", icon: DataBase },
    { id: "pipeline", text: "Deployment pipeline", icon: Deploy },
    { id: "notifications", text: "Email notifications", icon: Email },
    { id: "secrets", text: "Secrets manager", icon: Security },
  ];

  let query = "";
  let picked = null;

  $: shown = templates.filter((template) =>
    template.text.toLowerCase().includes(query.trim().toLowerCase()),
  );
</script>

<Stack gap={5}>
  <Search
    labelText="Filter templates"
    placeholder="Filter templates"
    bind:value={query}
  />
  <TileGrid
    items={shown}
    labelText="Templates"
    hideLabel
    minTileWidth="10rem"
    on:click:tile={(event) => (picked = event.detail.item)}
    let:item
  >
    <svelte:component this={item.icon} size={32} />
    <Text slot="empty">No templates match "{query}".</Text>
  </TileGrid>
  <Text>Picked: {picked ? picked.text : "none"}</Text>
</Stack>
