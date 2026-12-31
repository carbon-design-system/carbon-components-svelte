<script lang="ts">
  import { Tab, TabContent, Tabs, Tag } from "carbon-components-svelte";

  type File = {
    id: string;
    name: string;
    folder?: string;
    pinned?: boolean;
    unsaved?: boolean;
    problems?: number;
    look?: "preview" | "deleted";
  };

  const params = new URLSearchParams(location.search);
  const variant = params.get("variant") ?? "files";
  const type = params.get("type") === "default" ? "default" : "container";
  const dismissible = !params.has("fixed");
  if (params.has("rtl")) document.documentElement.dir = "rtl";

  const open: File[] = [
    { id: "ci", name: "ci.yml", pinned: true },
    {
      id: "check",
      name: "check.ts",
      folder: "src",
      unsaved: true,
      problems: 2,
    },
    { id: "check-test", name: "check.ts", folder: "tests" },
    { id: "ladder", name: "ladder.ts", look: "preview" },
    { id: "old", name: "steps.ts", look: "deleted" },
  ];
  const names = [
    "berth",
    "tide",
    "pilot",
    "crane",
    "cargo",
    "anchor",
    "harbor",
    "ballast",
    "mooring",
    "channel",
    "dredge",
    "manifest",
    "customs",
    "fender",
    "bollard",
  ];

  let files =
    variant === "many"
      ? [
          ...open,
          ...names.map((name): File => ({
            id: name,
            name: `${name}.ts`,
            folder: "src/port",
            unsaved: params.get("unsaved") === name,
          })),
        ]
      : open;
  let selectedId = params.get("selected") ?? "check";
</script>

<div class="page">
  <Tabs
    {type}
    {dismissible}
    overflow={params.has("scroll") ? "scroll" : "list"}
    secondaryLabelPosition={params.has("below") ? "below" : "end"}
    size={params.has("sm") ? "sm" : undefined}
    aria-label="Open files"
    bind:selectedId
    on:dismiss={({ detail }) => {
      files = files.filter((file) => file.id !== detail.id);
    }}
  >
    {#each files as file (file.id)}
      <Tab
        id={file.id}
        label={file.name}
        secondaryLabel={file.folder}
        pinned={file.pinned}
        unsaved={file.unsaved}
        disabled={params.has("disabled") && file.id === "check-test"}
      >
        <span class={file.look}>{file.name}</span>
        <svelte:fragment slot="badge">
          {#if file.problems}
            <Tag
              type="red"
              size="sm"
              count
              aria-label="{file.problems} problems">{file.problems}</Tag
            >
          {/if}
        </svelte:fragment>
      </Tab>
    {/each}
    <svelte:fragment slot="content">
      {#each files as file (file.id)}
        <TabContent>Content of {file.name}</TabContent>
      {/each}
    </svelte:fragment>
  </Tabs>
</div>

<style>
  .page {
    min-block-size: 26rem;
  }

  .preview {
    text-decoration: underline dashed;
    text-underline-offset: 0.25rem;
  }

  .deleted {
    text-decoration: line-through;
  }
</style>
