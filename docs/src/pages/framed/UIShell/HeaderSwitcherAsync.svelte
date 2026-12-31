<script>
  import {
    Content,
    Header,
    HeaderSwitcher,
    SkipToContent,
  } from "carbon-components-svelte";

  const accounts = [
    { id: "acme", text: "Acme Corp", description: "Administrator" },
    { id: "globex", text: "Globex Industries", description: "Editor" },
    { id: "initech", text: "Initech", description: "Viewer" },
  ];

  let items = [];
  let status;
  let selectedId = "acme";
  let requests = 0;

  // The first request fails, to show the error.
  function load() {
    if (items.length > 0 || status === "loading") return;
    status = "loading";
    requests += 1;
    setTimeout(() => {
      status = requests === 1 ? "error" : undefined;
      if (!status) items = accounts;
    }, 1500);
  }

  $: name = accounts.find((account) => account.id === selectedId)?.text;
</script>

<Header companyName="IBM" platformName="Cloud">
  <svelte:fragment slot="skipToContent"><SkipToContent /></svelte:fragment>
  <HeaderSwitcher
    text={name}
    {items}
    {status}
    bind:selectedId
    errorText="The accounts didn't load."
    on:open={load}
    on:retry={load}
  />
</Header>

<Content>
  <h1>{name}</h1>
</Content>
