<script>
  import {
    announce,
    breakpointObserver,
    Button,
    CodeEditor,
    ContentSwitcher,
    copyText,
    IconIndicator,
    jsonToNodes,
    Link,
    nodeToJson,
    Search,
    SearchMatches,
    Switch,
    Tag,
    TreeView,
  } from "carbon-components-svelte";
  import { tokenize } from "carbon-components-svelte/syntax";
  import SendAlt from "carbon-icons-svelte/lib/SendAlt.svelte";
  import { onMount, tick } from "svelte";

  const HEIGHT = 480;
  const REFUSED = "$.shipment.containers[136].weightKg";
  const SECRET = /key|token/i;

  const small = breakpointObserver().smallerThan("md");

  /** @param {number | string} weightKg The weight of container 136 */
  const toPayload = (weightKg, resend = {}) => ({
    id: "evt_7Hq2LmZ9",
    type: "shipment.updated",
    created: "2026-12-30T10:04:11.318Z",
    test: false,
    ...resend,
    signingKey: "whk_5e6ab81d0a97d07ec1",
    shipment: {
      reference: "TMF-20418",
      status: "discharging",
      vessel: { name: "Ellen Tide", imo: 9811000, voyage: "652W" },
      route: { from: "Shanghai", to: "Hamburg", via: [] },
      note: "Crane 3 is out of service until 14:00. Reefers go first, and the last containers are expected on the quay by 22:30.",
      customs: null,
      containers: Array.from({ length: 240 }, (_, i) => ({
        number: `TDMU${418200 + i * 13}`,
        type: ["40HC", "20GP", "40RF"][i % 3],
        weightKg: i === 136 ? weightKg : 9400 + ((i * 1373) % 17300),
        discharged: i < 151,
      })),
    },
  });

  let payload = toPayload("24180");
  let previousPayload;
  let sent = false;

  let treeView;
  let editor;
  let field;
  let view = 0;
  let searchText = "";
  let expandedIds = ["$.shipment"];
  let selectedIds = [];
  let currentMatchId;
  let matchIds = [];
  let matches = [];
  let currentMatch = null;
  let shownPaths = [];
  let copied = "";
  let timeout;

  $: isSecret = (path, key) => SECRET.test(key) && !shownPaths.includes(path);
  $: previous = previousPayload && jsonToNodes(previousPayload, { isSecret });
  $: nodes = jsonToNodes(payload, { isSecret, previous });
  $: text = nodeToJson({
    kind: "object",
    nodes: jsonToNodes(payload, {
      isSecret: (_path, key) => SECRET.test(key),
    }),
  });

  $: if (currentMatchId) selectedIds = [currentMatchId];
  $: path = selectedIds[0] ?? "$";
  $: node = findNode(nodes, path);

  $: isText = view === 1;
  $: count = isText ? matches.length : matchIds.length;
  $: position = isText
    ? matches.indexOf(currentMatch) + 1
    : matchIds.indexOf(currentMatchId) + 1;

  function findNode(nodes, id) {
    for (const node of nodes) {
      const found = node.id === id ? node : findNode(node.nodes ?? [], id);
      if (found) return found;
    }
    return undefined;
  }

  onMount(() => {
    treeView.showNode(REFUSED, { focus: false });
    return () => clearTimeout(timeout);
  });

  async function showRefused() {
    view = 0;
    searchText = "";
    await tick();
    treeView.showNode(REFUSED);
  }

  async function showSelected() {
    await tick();
    if (selectedIds[0]) treeView?.showNode(selectedIds[0], { focus: false });
  }

  function sendAgain() {
    previousPayload = payload;
    payload = toPayload(24180, {
      resend: { of: "evt_7Hq2LmZ9", reason: "corrected" },
    });
    sent = true;
    announce("Delivered");
  }

  function toggleSecret() {
    shownPaths = shownPaths.includes(path)
      ? shownPaths.filter((shown) => shown !== path)
      : [...shownPaths, path];
  }

  function getValue() {
    if (!node) return nodeToJson({ kind: "object", nodes });
    const real =
      node.kind === "secret" ? findNode(jsonToNodes(payload), path) : node;
    return real.kind === "string" ? JSON.parse(real.value) : nodeToJson(real);
  }

  async function copy(id, value) {
    await copyText(value);
    copied = id;
    announce("Copied");
    clearTimeout(timeout);
    timeout = setTimeout(() => (copied = ""), 2000);
  }

  /** The parts of a row, each cut where the match starts and ends. */
  function toParts(node, match) {
    const parts =
      node.kind === "range"
        ? [["count", node.text]]
        : node.nodes
          ? [
              ["key", node.key],
              ["key", " "],
              ["count", node.value],
            ]
          : [
              ["key", node.key],
              ["colon", ": "],
              [node.kind, node.value],
            ];
    const [start, end] = match?.range ?? [0, 0];
    let offset = 0;
    return parts.map(([type, text]) => {
      const from = Math.max(start - offset, 0);
      const to = Math.max(end - offset, 0);
      offset += text.length;
      return {
        type,
        text,
        before: text.slice(0, from),
        marked: text.slice(from, to),
        after: text.slice(to),
      };
    });
  }
</script>

<div class="head">
  <div>
    <h3>shipment.updated <span>TMF-20418</span></h3>
    <div class="status">
      {#if sent}
        <IconIndicator kind="succeeded" label="200 at 11:21:36" />
      {:else}
        <IconIndicator kind="failed" label="422 at 11:04:11, try 3 of 5" />
        <Link
          href="#refused"
          on:click={(event) => {
            event.preventDefault();
            showRefused();
          }}
        >
          shipment.containers[136].weightKg must be a number
        </Link>
      {/if}
    </div>
  </div>
  <Button
    kind={sent ? "tertiary" : "primary"}
    icon={SendAlt}
    fullWidth={$small}
    on:click={sendAgain}
  >
    Send again
  </Button>
</div>

<div class="bar">
  <div class="find">
    <Search
      size="lg"
      labelText="Search the payload"
      placeholder="Key or value"
      bind:ref={field}
      bind:value={searchText}
    />
    <SearchMatches
      size="lg"
      {field}
      count={searchText.trim() ? count : undefined}
      {position}
      on:previous={() => (isText ? editor : treeView).previousMatch()}
      on:next={() => (isText ? editor : treeView).nextMatch()}
    />
  </div>
  <div class="view">
    <ContentSwitcher bind:selectedIndex={view} on:change={showSelected}>
      <Switch text="Tree" />
      <Switch text="Text" />
    </ContentSwitcher>
  </div>
</div>

<div class="box">
  <div class="path">
    {#if isText}
      <span class="lines">
        {text.split("\n").length.toLocaleString("en-US")} lines
      </span>
    {:else}
      <!-- Right to left, so that a long path is cut at its start. -->
      <code dir="rtl"><bdi dir="ltr">{path}</bdi></code>
    {/if}
    <div class="actions">
      {#if isText}
        <Button kind="ghost" size="small" on:click={() => copy("text", text)}>
          <span class="swap" class:done={copied === "text"}>
            <span>Copy all</span><span>Copied</span>
          </span>
        </Button>
      {:else}
        {#if node && SECRET.test(node.key)}
          <Button kind="ghost" size="small" on:click={toggleSecret}>
            <span class="swap" class:done={shownPaths.includes(path)}>
              <span>Show</span><span>Hide</span>
            </span>
          </Button>
        {/if}
        <Button kind="ghost" size="small" on:click={() => copy("path", path)}>
          <span class="swap" class:done={copied === "path"}>
            <span>Copy path</span><span>Copied</span>
          </span>
        </Button>
        <Button
          kind="ghost"
          size="small"
          on:click={() => copy("value", getValue())}
        >
          <span class="swap" class:done={copied === "value"}>
            <span>Copy value</span><span>Copied</span>
          </span>
        </Button>
      {/if}
    </div>
  </div>
  {#if isText}
    <CodeEditor
      bind:this={editor}
      bind:matches
      bind:currentMatch
      readonly
      flush
      hideLabel
      labelText="Payload"
      language="json"
      highlight={tokenize}
      height="{HEIGHT}px"
      value={text}
      {searchText}
    />
  {:else}
    <TreeView
      bind:this={treeView}
      bind:expandedIds
      bind:selectedIds
      bind:currentMatchId
      bind:matchIds
      activeId={selectedIds[0]}
      dir="ltr"
      variant="ghost"
      size={$small ? "default" : "compact"}
      hideLabel
      labelText="Payload"
      {nodes}
      {searchText}
      virtualize={{ containerHeight: HEIGHT }}
      stickyParents
      let:node
      let:match
    >
      <span class="row">
        {#each toParts(node, match) as part}<span class={part.type}
            >{#if part.type === "secret"}<span class="bx--visually-hidden"
                >Hidden</span
              ><span aria-hidden="true">{part.text}</span
              >{:else if part.marked}<span
                class="bx--tree-node__match"
                class:bx--tree-node__match--current={match?.current}
                >{part.before}<mark>{part.marked}</mark>{part.after}</span
              >{:else}{part.text}{/if}</span
          >{/each}
      </span>
      <svelte:fragment slot="badgeChildren" let:node>
        {#if node.changed}
          <Tag size="sm" type="blue">
            {node.changed === "new" ? "New" : "Changed"}
          </Tag>
        {:else if node.changes && !node.expanded}
          <span class="inside">
            {node.changes}
            {node.changes === 1 ? "change" : "changes"} inside
          </span>
        {/if}
      </svelte:fragment>
    </TreeView>
  {/if}
</div>

<style>
  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1rem;
    margin-block-end: 1.5rem;
  }

  h3 {
    margin-block-end: 0.5rem;
    font-size: 1.25rem;
    font-weight: 400;
    line-height: 1.4;
  }

  h3 span,
  .lines,
  .inside {
    color: var(--cds-text-secondary);
  }

  .status {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.25rem 1rem;
  }

  .bar {
    display: flex;
    gap: 1rem;
    margin-block-end: 1rem;
  }

  .find {
    display: flex;
    flex: 1;
    min-inline-size: 0;
  }

  .view {
    flex: none;
    inline-size: 12rem;
  }

  .box {
    border: 1px solid var(--cds-border-subtle);
    background: var(--cds-background);
  }

  .path {
    display: flex;
    align-items: center;
    block-size: 2.5rem;
    border-block-end: 1px solid var(--cds-border-subtle);
    padding-inline: 1rem 0.25rem;
  }

  code,
  .lines {
    overflow: hidden;
    flex: 1;
    font-size: 0.75rem;
    line-height: 1.25rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  code {
    text-align: left;
  }

  .actions {
    display: flex;
    flex: none;
  }

  .swap {
    display: inline-grid;
  }

  .swap > span {
    grid-area: 1 / 1;
  }

  .swap:not(.done) > :last-child,
  .done > :first-child {
    visibility: hidden;
  }

  .row {
    font-family: "IBM Plex Mono", monospace;
    white-space: pre;
  }

  .key {
    color: var(--cds-text-primary);
  }

  .string {
    color: var(--cds-syntax-string);
  }

  .number {
    color: var(--cds-syntax-number);
  }

  .boolean {
    color: var(--cds-syntax-bool);
  }

  .null {
    color: var(--cds-syntax-null);
  }

  .count,
  .colon,
  .secret {
    color: var(--cds-text-secondary);
  }

  .count {
    font-family: "IBM Plex Sans", sans-serif;
  }

  .inside {
    font-size: 0.75rem;
    line-height: 1rem;
  }

  @media (max-width: 41.98rem) {
    .bar {
      flex-direction: column;
    }

    .view {
      inline-size: 100%;
    }

    .path {
      flex-direction: column;
      align-items: stretch;
      block-size: auto;
      padding: 0.5rem 1rem 0;
    }

    .actions {
      margin-inline-start: -1rem;
    }
  }

  @media (forced-colors: active) {
    .row span {
      color: inherit;
    }
  }
</style>
