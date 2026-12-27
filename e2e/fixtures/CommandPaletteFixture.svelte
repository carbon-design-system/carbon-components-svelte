<script lang="ts">
  import {
    CommandPalette,
    ConfirmModal,
    Content,
    Header,
    HeaderGlobalAction,
    HeaderUtilities,
    Link,
  } from "carbon-components-svelte";
  import Search from "carbon-icons-svelte/lib/Search.svelte";
  import { onMount } from "svelte";
  import { commands, docs, pages, resources } from "./command-palette-data";

  // The same keys on every machine, or the layout sweep differs in CI.
  Object.defineProperty(navigator, "userAgentData", {
    configurable: true,
    value: { platform: "Linux" },
  });
  onMount(() => () => Reflect.deleteProperty(navigator, "userAgentData"));

  const params = new URLSearchParams(location.search);
  const state = params.get("state");
  if (params.has("rtl")) document.documentElement.dir = "rtl";

  let open = !params.has("closed");
  let query = params.get("query") ?? "";
  let last = "";
  let fail = state === "error";
  let deleting = false;

  async function findResources(text: string) {
    if (state === "wait") await new Promise(() => {});
    if (fail) {
      fail = false;
      throw new Error("offline");
    }
    const items = resources.filter((item) => item.text.includes(text));
    return { items: items.slice(0, 5), total: items.length };
  }
</script>

<Header companyName="IBM" platformName="Cloud">
  <HeaderUtilities>
    <HeaderGlobalAction
      iconDescription="Search"
      icon={Search}
      on:click={() => {
        open = true;
      }}
    />
  </HeaderUtilities>
</Header>
<Content>
  <p data-testid="last">{last}</p>
</Content>

<CommandPalette
  bind:open
  bind:query
  shortcut="mod+k"
  placeholder="Pages, commands, resources, docs"
  recent={[pages[6], commands[2]]}
  groups={[
    { id: "pages", label: "Pages", items: pages },
    { id: "commands", label: "Commands", items: commands, prefix: ">" },
    { id: "docs", label: "Docs", items: docs, limit: 3 },
    { id: "resources", label: "Resources", load: findResources },
  ]}
  on:select={({ detail }) => {
    deleting = detail.item.id === "delete";
    last = [detail.item.text, detail.step?.text].filter(Boolean).join(": ");
  }}
  on:view:all={({ detail }) => {
    last = `All ${detail.group}: ${detail.query}`;
  }}
>
  <Link slot="noResults" href="#docs">Search in the docs</Link>
</CommandPalette>

<ConfirmModal
  bind:open={deleting}
  title="Delete this project?"
  confirmText="Delete"
/>
