<script>
  import { Button, CommandPalette, Link } from "carbon-components-svelte";

  const pages = [
    { id: "instances", text: "Instances", endText: "Compute" },
    { id: "invoices", text: "Invoices", endText: "Billing" },
  ];

  const names = Array.from(
    { length: 24 },
    (_, i) => `worker-fra-${String(i + 1).padStart(2, "0")}`,
  );

  let open = false;

  /** Stands in for a request, such as `fetch(url, { signal })`. */
  async function findResources(query, { signal }) {
    await new Promise((resolve) => setTimeout(resolve, 800));
    signal.throwIfAborted();
    const found = names.filter((name) => name.includes(query.toLowerCase()));
    return {
      items: found
        .slice(0, 5)
        .map((text) => ({ id: text, text, endText: "Instance" })),
      total: found.length,
    };
  }
</script>

<Button on:click={() => (open = true)}>Search</Button>

<CommandPalette
  bind:open
  placeholder='Try "worker"'
  groups={[
    { id: "pages", label: "Pages", items: pages },
    { id: "resources", label: "Resources", load: findResources },
  ]}
  on:view:all={({ detail }) => {
    console.log("view:all", detail);
  }}
>
  <Link slot="noResults" href="https://cloud.ibm.com/docs">
    Search in the docs
  </Link>
</CommandPalette>
