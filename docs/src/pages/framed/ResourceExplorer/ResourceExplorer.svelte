<script>
  import {
    announce,
    Breadcrumb,
    BreadcrumbItem,
    breakpointObserver,
    Button,
    ContainedList,
    ContainedListItem,
    ContextMenuDivider,
    ContextMenuOption,
    DataTable,
    DescriptionList,
    DescriptionListItem,
    IconIndicator,
    Link,
    Modal,
    NotificationQueue,
    OverflowMenu,
    OverflowMenuItem,
    Search,
    Stack,
    Text,
    TextInput,
    Toolbar,
    ToolbarBatchActions,
    TreeView,
  } from "carbon-components-svelte";
  import ChevronDown from "carbon-icons-svelte/lib/ChevronDown.svelte";
  import ChevronLeft from "carbon-icons-svelte/lib/ChevronLeft.svelte";
  import ChevronUp from "carbon-icons-svelte/lib/ChevronUp.svelte";
  import { tick } from "svelte";

  // DEMO ONLY: the resources, and a server that has the ones in Tokyo.
  const files = [
    "autoscaler.yaml",
    "config-map.yaml",
    "deployment.yaml",
    "network-policy.yaml",
    "secrets.yaml",
    "service.yaml",
  ];
  const statuses = {
    "frankfurt/accounts/api/secrets.yaml": "failed",
    "frankfurt/accounts/worker/service.yaml": "caution-minor",
    "frankfurt/payments/api/config-map.yaml": "caution-minor",
    "dallas/fraud-check/api/deployment.yaml": "in-progress",
    "dallas/statements/worker/secrets.yaml": "failed",
    "tokyo/payments/api/secrets.yaml": "caution-minor",
  };
  const reasons = {
    failed: "Failed at 14:08. The certificate expired on Dec 21.",
    "caution-minor": "Late. The last update was due on Dec 20.",
    "in-progress": "Running since 14:02",
  };

  function region(id) {
    const services = ["accounts", "fraud-check", "payments", "statements"];
    return services.map((service) => ({
      id: `${id}/${service}`,
      text: service,
      nodes: ["api", "worker"].map((part, index) => ({
        id: `${id}/${service}/${part}`,
        text: `${service}-${part}`,
        nodes: files.slice(index).map((file) => ({
          id: `${id}/${service}/${part}/${file}`,
          text: file,
          status: statuses[`${id}/${service}/${part}/${file}`],
        })),
      })),
    }));
  }

  let requests = 0;
  async function fetchChildren(id) {
    await new Promise((resolve) => setTimeout(resolve, 800));
    requests += 1;
    if (requests === 1) throw new Error("503 Service Unavailable");
    return region(id);
  }

  let nodes = [
    { id: "dallas", text: "Dallas", nodes: region("dallas") },
    { id: "frankfurt", text: "Frankfurt", nodes: region("frankfurt") },
    {
      id: "tokyo",
      text: "Tokyo",
      hasChildren: true,
      holds: { "caution-minor": 1 },
    },
  ];

  /** The one resource that every pane shows, or `null`. */
  let activeId = "frankfurt/accounts/api/secrets.yaml";
  let selectedIds = [activeId];
  let expandedIds = [
    "frankfurt",
    "frankfurt/accounts",
    "frankfurt/accounts/api",
  ];
  let levelId;
  /** On a phone, whether the details show in place of the level. */
  let reading = false;
  /** The rows that are checked in the table. */
  let checkedIds = [];

  let treeView;
  let toasts;
  let field;
  let treePane;
  let tablePane = null;
  let detailsPane = null;

  const breakpoint = breakpointObserver();
  const isPhone = breakpoint.smallerThan("md");
  const isWide = breakpoint.largerThan("lg");

  const isBranch = (node) => Boolean(node.nodes || node.hasChildren);

  /** The nodes from the top down to this one. */
  function findPath(list, id) {
    for (const node of list) {
      if (node.id === id) return [node];
      const rest = findPath(node.nodes ?? [], id);
      if (rest.length) return [node, ...rest];
    }
    return [];
  }

  const joinNames = (path) => path.map(({ text }) => text).join(" / ");

  $: path = findPath(nodes, activeId);
  $: active = path.at(-1);
  $: showsDetails =
    active && ($isWide || ($isPhone ? reading : !isBranch(active)));
  $: showsTable = !$isPhone && ($isWide || !showsDetails);
  // The table shows a branch, or the branch around a file.
  $: tablePath = active && !isBranch(active) ? path.slice(0, -1) : path;
  $: branch = tablePath.at(-1);

  // Status
  const words = {
    failed: "failed",
    "caution-minor": "late",
    "in-progress": "running",
  };

  function statusText(status, count) {
    const word = words[status];
    return count === undefined ? word[0].toUpperCase() + word.slice(1) : word;
  }

  /** How many nodes in a list, and in the branches in it, have each status. */
  function countStatuses(list, counts = {}) {
    for (const { status, holds, nodes: children } of list) {
      const own = status ? { [status]: 1 } : (holds ?? {});
      for (const [kind, count] of Object.entries(own)) {
        counts[kind] = (counts[kind] ?? 0) + count;
      }
      if (children) countStatuses(children, counts);
    }
    return counts;
  }

  /** The statuses of a file or inside a branch, the worst one first. */
  function describe(node) {
    if (node.status) {
      return [{ kind: node.status, label: statusText(node.status) }];
    }
    const counts = countStatuses([node]);
    return Object.keys(words)
      .filter((kind) => counts[kind])
      .map((kind) => ({ kind, label: `${counts[kind]} ${words[kind]}` }));
  }

  $: problems = describe({ nodes })
    .filter(({ kind }) => kind !== "in-progress")
    .map(({ label }) => label)
    .join(", ");
  $: activeStatuses = active ? describe(active) : [];

  // Picking a resource
  async function pick(id) {
    checkedIds = [];
    if (id === null) {
      activeId = null;
      selectedIds = [];
    } else {
      treeView.showNode(id, { focus: false });
      await tick();
      if (isBranch(active)) open(id);
    }
    keepFocus();
  }

  /**
   * What had the focus can be gone, such as a row of a table that now shows
   * another branch. The pane takes it, and its name says where the reader is.
   */
  async function keepFocus() {
    await tick();
    requestAnimationFrame(() => {
      // Nothing, or something that is hidden now.
      if (document.activeElement.offsetParent) return;
      (tablePane ?? detailsPane ?? treePane)?.focus();
    });
  }

  async function closeDetails() {
    if (!$isPhone) {
      pick(path.at(-2)?.id ?? null);
      return;
    }
    reading = false;
    await tick();
    // Back to the row it came from.
    if (isBranch(active)) treePane.focus();
    else treeView.showNode(active.id, { select: false });
  }

  /** Set while "Next problem" or F8 is on its way to a node. */
  let goesToProblem = false;
  function nextProblem() {
    if ($isPhone) {
      const ids = findProblemIds(nodes);
      if (!ids.length) return;
      pick(ids[(ids.indexOf(activeId) + 1) % ids.length]);
      reading = true;
    } else {
      goesToProblem = true;
      treeView.nextProblem();
    }
  }

  /** From top to bottom, without the branches that aren't loaded. */
  function findProblemIds(list) {
    return list.flatMap(({ id, status, nodes: children }) => {
      if (children) return findProblemIds(children);
      return status && status !== "in-progress" ? [id] : [];
    });
  }

  // Loading a branch: the tree asks, and the table shows the same request.
  let loads = {};
  async function loadChildren({ id }) {
    loads = { ...loads, [id]: "loading" };
    try {
      const children = await fetchChildren(id);
      nodes = changeLists(nodes, (list) =>
        list.map((node) =>
          node.id === id ? { id, text: node.text, nodes: children } : node,
        ),
      );
      loads = { ...loads, [id]: "loaded" };
      return { nodes: children };
    } catch (error) {
      loads = { ...loads, [id]: "failed" };
      throw error;
    }
  }

  $: isLoading = loads[branch?.id] === "loading";
  $: hasFailed = loads[branch?.id] === "failed";

  // A branch that isn't loaded opens in the tree, which loads it.
  $: if (branch?.hasChildren) open(branch.id);
  function open(id) {
    if (!expandedIds.includes(id)) expandedIds = [...expandedIds, id];
  }

  // Search
  let searchText = "";
  let currentMatchId;
  let matchIds = [];
  $: isSearching = searchText.trim() !== "";
  $: position = matchIds.indexOf(currentMatchId) + 1;
  $: matchCount = `${matchIds.length} ${matchIds.length === 1 ? "match" : "matches"}`;
  $: found = $isPhone ? matchCount : `${position} of ${matchIds.length}`;
  $: searchStatus = matchIds.length ? found : "No matches";
  $: if (isSearching) {
    announce(searchStatus, { channel: "search", debounce: 300 });
  }

  function handleSearchKeydown(event) {
    if (event.key === "Enter") {
      event.preventDefault();
      if (event.shiftKey) treeView.previousMatch();
      else treeView.nextMatch();
    } else if (event.key === "ArrowDown" && position && !$isPhone) {
      event.preventDefault();
      treeView.showNode(currentMatchId, { select: false, expand: false });
    }
  }

  function handleTreeKeydown(event) {
    if (event.key === "Escape" && isSearching) field.focus();
    else if (event.key === "F8" && problems) goesToProblem = true;
  }

  async function pickMatch(node) {
    searchText = "";
    await tick();
    pick(node.id);
    if (isBranch(node)) levelId = node.id;
    else reading = true;
  }

  // Changes. Each has the same way back, wherever it started.
  const byName = (a, b) => a.text.localeCompare(b.text, "en");

  /** The tree with `change` applied to every list of nodes in it. */
  function changeLists(list, change, parentId = null) {
    return change(list, parentId).map((node) =>
      node.nodes
        ? { ...node, nodes: changeLists(node.nodes, change, node.id) }
        : node,
    );
  }

  const without = (list, id) =>
    changeLists(list, (children) => children.filter((node) => node.id !== id));

  const withNode = (list, node, parentId) =>
    changeLists(list, (children, id) =>
      id === parentId ? [...children, node].sort(byName) : children,
    );

  const withText = (list, id, text) =>
    changeLists(list, (children) =>
      children
        .map((node) => (node.id === id ? { ...node, text } : node))
        .sort(byName),
    );

  let toastId;
  /** Applies a change. Its Undo also picks what was picked before it. */
  function apply(title, change, undo, back = activeId) {
    nodes = change(nodes);
    checkedIds = [];
    toasts.remove(toastId);
    toastId = toasts.add({
      kind: "success",
      title,
      action: {
        label: "Undo",
        onClick: async () => {
          nodes = undo(nodes);
          await tick();
          pick(back);
        },
      },
    });
    keepFocus();
  }

  function rename(id, text) {
    const before = findPath(nodes, id).at(-1).text;
    if (text === before) return;
    apply(
      `${before} renamed to ${text}`,
      (list) => withText(list, id, text),
      (list) => withText(list, id, before),
    );
  }

  function remove(id) {
    const way = findPath(nodes, id);
    const node = way.at(-1);
    const parentId = way.at(-2)?.id ?? null;
    const back = activeId;
    // The panes can't show a resource that is gone.
    if (path.includes(node)) {
      activeId = parentId;
      selectedIds = parentId === null ? [] : [parentId];
      levelId = parentId;
      reading = false;
    }
    apply(
      `${node.text} deleted`,
      (list) => without(list, id),
      (list) => withNode(list, node, parentId),
      back,
    );
  }

  function move(ids, toId) {
    const moves = ids.map((id) => {
      const way = findPath(nodes, id);
      return { node: way.at(-1), fromId: way.at(-2)?.id ?? null };
    });
    const what =
      ids.length === 1 ? moves[0].node.text : `${ids.length} resources`;
    apply(
      `${what} moved to ${findPath(nodes, toId).at(-1).text}`,
      (list) =>
        moves.reduce(
          (next, { node }) => withNode(without(next, node.id), node, toId),
          list,
        ),
      (list) =>
        moves.reduce(
          (next, { node, fromId }) =>
            withNode(without(next, node.id), node, fromId),
          list,
        ),
    );
    // It can be in a branch that is closed now.
    if (!$isPhone) tick().then(() => pick(activeId));
  }

  /** Why a name can't be used, or `null`. */
  function findNameError(text, siblings) {
    if (!text) return "Enter a name";
    if (siblings.some((node) => node.text === text)) {
      return `${text} is already here`;
    }
    return null;
  }

  // The rename dialog. In the tree, the name is edited in its row.
  let renamedId = null;
  let name = "";
  let nameError = null;

  function openRename(id) {
    renamedId = id;
    name = findPath(nodes, id).at(-1).text;
    nameError = null;
  }

  function submitRename() {
    const parent = findPath(nodes, renamedId).at(-2);
    const siblings = (parent?.nodes ?? nodes).filter(
      (node) => node.id !== renamedId,
    );
    nameError = findNameError(name.trim(), siblings);
    if (nameError) return;
    rename(renamedId, name.trim());
    renamedId = null;
  }

  // The dialog that moves one resource, or several from the table.
  let isMoving = false;
  let movedIds = [];
  let targetIds = [];
  let targetExpandedIds = [];
  /** The branches that can't take the resources, with the reason. */
  let refusals = new Map();
  let targets = [];
  $: target = targetIds[0];

  function openMove(ids) {
    const moved = ids.map((id) => findPath(nodes, id).at(-1));
    movedIds = ids;
    targetIds = [];
    targetExpandedIds = findPath(nodes, ids[0]).map(({ id }) => id);
    refusals = new Map();
    targets = findTargets(nodes, moved);
    isMoving = true;
  }

  function findTargets(list, moved) {
    return list
      .filter((node) => node.nodes && !moved.includes(node))
      .map((node) => {
        const reason = findRefusal(node, moved);
        if (reason) refusals.set(node.id, reason);
        const inner = findTargets(node.nodes, moved);
        return {
          id: node.id,
          text: node.text,
          badge: reason,
          ...(inner.length > 0 && { nodes: inner }),
        };
      });
  }

  function findRefusal(node, moved) {
    if (node.nodes.includes(moved[0])) return "Now here";
    const isTaken = node.nodes.some((child) =>
      moved.some(({ text }) => text === child.text),
    );
    return isTaken ? "Name taken" : undefined;
  }

  const headers = [
    { key: "text", value: "Name" },
    { key: "status", value: "State", width: "9rem", sort: false },
    { key: "menu", value: "Actions", empty: true, width: "4rem" },
  ];
</script>

<NotificationQueue bind:this={toasts} />

<div class="explorer" class:wide={$isWide} class:phone={$isPhone}>
  <!-- Not a `section`: Carbon's reset shows a hidden one. -->
  <div
    bind:this={treePane}
    tabindex="-1"
    role="region"
    aria-label={$isPhone && branch ? branch.text : "All resources"}
    hidden={$isPhone && reading}
  >
    <Search
      size={$isPhone ? "lg" : "sm"}
      labelText="Search resources"
      placeholder="Search by name"
      bind:ref={field}
      bind:value={searchText}
      on:keydown={handleSearchKeydown}
    />
    <div class="line">
      <Text type="label-01">
        {isSearching ? searchStatus : problems || "No problems"}
      </Text>
      {#if isSearching && !$isPhone}
        <div>
          <Button
            kind="ghost"
            size="small"
            icon={ChevronUp}
            iconDescription="Previous match"
            disabled={!position}
            on:click={() => treeView.previousMatch()}
          />
          <Button
            kind="ghost"
            size="small"
            icon={ChevronDown}
            iconDescription="Next match"
            tooltipAlignment="end"
            disabled={!position}
            on:click={() => treeView.nextMatch()}
          />
        </div>
      {:else if !isSearching && problems}
        <Button kind="ghost" size="small" on:click={nextProblem}>
          Next problem
        </Button>
      {/if}
    </div>
    {#if $isPhone && isSearching}
      <ContainedList aria-label="Matches">
        {#each matchIds.slice(0, 50) as id (id)}
          {@const way = findPath(nodes, id)}
          <ContainedListItem interactive on:click={() => pickMatch(way.at(-1))}>
            <Stack tag="span">
              <Text tag="span">{way.at(-1).text}</Text>
              <Text tag="span" type="helper-text-01" color="secondary"
                >{joinNames(way.slice(0, -1))}</Text
              >
            </Stack></ContainedListItem
          >
        {/each}
      </ContainedList>
    {/if}
    <div hidden={$isPhone && isSearching}>
      <TreeView
        bind:this={treeView}
        bind:activeId
        bind:selectedIds
        bind:expandedIds
        bind:levelId
        bind:currentMatchId
        bind:matchIds
        labelText="Resources"
        hideLabel={!$isPhone}
        {nodes}
        {searchText}
        {statusText}
        {loadChildren}
        editable
        validateName={(text, { siblings }) => findNameError(text, siblings)}
        virtualize={{ containerHeight: 480 }}
        stickyParents
        levelsBelow="md"
        on:keydown={handleTreeKeydown}
        on:focus={({ detail }) => {
          if (goesToProblem) pick(detail.id);
          goesToProblem = false;
        }}
        on:select={() => {
          checkedIds = [];
          reading = true;
          keepFocus();
        }}
        on:level={({ detail }) => (activeId = detail.id)}
        on:rename={({ detail }) => rename(detail.id, detail.text)}
        on:delete={({ detail }) => remove(detail.id)}
      >
        <svelte:fragment slot="menu" let:node>
          <ContextMenuOption
            labelText="Rename"
            shortcut="F2"
            on:click={() => {
              if ($isPhone) openRename(node.id);
              else treeView.editNode(node.id);
            }}
          />
          <ContextMenuOption
            labelText="Move to"
            on:click={() => openMove([node.id])}
          />
          <ContextMenuDivider />
          <ContextMenuOption
            kind="danger"
            labelText="Delete"
            shortcut="Delete"
            on:click={() => treeView.deleteNode(node.id)}
          />
        </svelte:fragment>
      </TreeView>
    </div>
  </div>

  {#if showsTable}
    <section
      bind:this={tablePane}
      tabindex="-1"
      aria-label="Resources in {branch?.text ?? 'all regions'}"
    >
      <!-- Another branch is another table: not sorted, and with its own skeleton. -->
      {#key `${branch?.id} ${hasFailed}`}
        <DataTable
          size="medium"
          sortable
          batchSelection
          bind:selectedRowIds={checkedIds}
          rowClass={({ row }) => (row.id === activeId ? "active-row" : "")}
          {headers}
          rows={(branch ? branch.nodes : nodes) ?? []}
          loading={isLoading}
          skeletonCount={4}
        >
          <Toolbar size="sm">
            <ToolbarBatchActions
              formatTotalSelected={(total) => `${total} selected`}
            >
              <Button on:click={() => openMove([...checkedIds])}>Move to</Button
              >
            </ToolbarBatchActions>
            {#if !checkedIds.length}<div class="path">
                <Breadcrumb
                  noTrailingSlash
                  overflow="menu"
                  labelText="Branches above the table"
                >
                  <BreadcrumbItem
                    href="#resources"
                    isCurrentPage={!branch}
                    on:click={(event) => {
                      event.preventDefault();
                      pick(null);
                    }}
                  >
                    Resources
                  </BreadcrumbItem>
                  {#each tablePath as node (node.id)}
                    <BreadcrumbItem
                      href="#{node.id}"
                      isCurrentPage={node === branch}
                      on:click={(event) => {
                        event.preventDefault();
                        pick(node.id);
                      }}
                    >
                      {node.text}
                    </BreadcrumbItem>
                  {/each}
                </Breadcrumb>
              </div>{/if}
          </Toolbar>
          <svelte:fragment slot="cell" let:row let:cell>
            {#if cell.key === "text"}
              <Link
                href="#{row.id}"
                aria-current={row.id === activeId ? "true" : undefined}
                on:click={(event) => {
                  event.preventDefault();
                  pick(row.id);
                }}
              >
                {row.text}
              </Link>
            {:else if cell.key === "status"}
              {#each describe(row).slice(0, 1) as { kind, label }}
                <IconIndicator {kind} {label} />
              {/each}
            {:else}
              <OverflowMenu
                portalMenu
                flipped
                size="sm"
                iconDescription="Actions for {row.text}"
              >
                <OverflowMenuItem
                  text="Rename"
                  on:click={() => openRename(row.id)}
                />
                <OverflowMenuItem
                  text="Move to"
                  on:click={() => openMove([row.id])}
                />
                <OverflowMenuItem
                  danger
                  hasDivider
                  text="Delete"
                  on:click={() => remove(row.id)}
                />
              </OverflowMenu>
            {/if}
          </svelte:fragment>
          <svelte:fragment slot="empty">
            {#if hasFailed}
              <div class="failed">
                <Stack gap={4}>
                  <IconIndicator
                    kind="failed"
                    label="Couldn't load {branch.text}"
                  />
                  <div>
                    <Button
                      kind="tertiary"
                      size="small"
                      on:click={() => {
                        treeView.reloadNode(branch.id);
                        keepFocus();
                      }}>Try again</Button
                    >
                  </div></Stack
                >
              </div>
            {:else}
              {branch?.text ?? "This list"} is empty
            {/if}
          </svelte:fragment>
        </DataTable>
      {/key}
    </section>
  {/if}

  {#if showsDetails}
    <section
      class="details"
      bind:this={detailsPane}
      tabindex="-1"
      aria-label="Details of {active.text}"
    >
      <Stack gap={5}>
        {#if !$isWide}
          {@const back =
            ($isPhone && isBranch(active) ? active : path.at(-2))?.text ??
            "Resources"}
          <div class="edge">
            <Button
              kind="ghost"
              size={$isPhone ? "default" : "small"}
              aria-label="Back to {back}"
              on:click={closeDetails}
            >
              <ChevronLeft />
              {back}
            </Button>
          </div>
        {/if}
        <div>
          <Text type="body-compact-01" color="secondary">
            {joinNames(path.slice(0, -1)) || "Resources"}
          </Text>
          <Text type="heading-03" tag="h2">{active.text}</Text>
        </div>
        {#each activeStatuses as { kind, label }}
          <IconIndicator
            {kind}
            label={active.status ? reasons[kind] : `${label} inside`}
          />
        {/each}
        <DescriptionList layout="horizontal" gap={3}>
          <DescriptionListItem term="Type">
            {isBranch(active) ? "Branch" : "File"}
          </DescriptionListItem>
          {#if isBranch(active)}
            <DescriptionListItem term="Items">
              {active.nodes?.length ?? "Not loaded yet"}
            </DescriptionListItem>
          {/if}
          <DescriptionListItem term="Changed">Dec 21, 2026</DescriptionListItem>
        </DescriptionList>
        <div class="edge">
          <Button
            kind="ghost"
            size={$isPhone ? "default" : "small"}
            on:click={() => openRename(active.id)}
          >
            Rename
          </Button>
          <Button
            kind="ghost"
            size={$isPhone ? "default" : "small"}
            on:click={() => openMove([active.id])}
          >
            Move to
          </Button>
          <Button
            kind="danger-ghost"
            size={$isPhone ? "default" : "small"}
            on:click={() => remove(active.id)}
          >
            Delete
          </Button>
        </div>
      </Stack>
    </section>
  {/if}
</div>

<Modal
  size="xs"
  hasForm
  open={renamedId !== null}
  modalHeading="Rename"
  primaryButtonText="Save"
  secondaryButtonText="Cancel"
  selectorPrimaryFocus="#resource-name"
  on:click:button--secondary={() => (renamedId = null)}
  on:close={() => (renamedId = null)}
  on:transitionend={keepFocus}
  on:submit={submitRename}
>
  <TextInput
    id="resource-name"
    labelText="Name"
    bind:value={name}
    invalid={nameError !== null}
    invalidText={nameError ?? ""}
  />
</Modal>

<Modal
  size="xs"
  bind:open={isMoving}
  modalHeading="Move {movedIds.length === 1
    ? findPath(nodes, movedIds[0]).at(-1)?.text
    : `${movedIds.length} resources`}"
  primaryButtonText="Move"
  primaryButtonDisabled={target === undefined || refusals.has(target)}
  secondaryButtonText="Cancel"
  shouldSubmitOnEnter={false}
  selectorPrimaryFocus=".targets [tabindex='0']"
  on:click:button--secondary={() => (isMoving = false)}
  on:transitionend={keepFocus}
  on:submit={() => {
    isMoving = false;
    move(movedIds, target);
  }}
>
  <div class="targets">
    {#key movedIds}<TreeView
        labelText="Pick a branch"
        nodes={targets}
        bind:selectedIds={targetIds}
        bind:expandedIds={targetExpandedIds}
      />{/key}
  </div>
</Modal>

<style>
  .explorer {
    display: grid;
    align-items: start;
    gap: var(--cds-spacing-05);
    grid-template-columns: 16rem minmax(0, 1fr);
  }

  .wide {
    grid-template-columns: 16rem minmax(0, 1fr) 20rem;
  }

  .phone {
    grid-template-columns: minmax(0, 1fr);
  }

  .line {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-block-size: 2rem;
    padding-inline-start: var(--cds-spacing-05);
    background: var(--cds-layer);
  }

  .details {
    padding: var(--cds-spacing-05);
    background: var(--cds-layer);
    overflow-wrap: anywhere;
  }

  /* The table keeps this space for its focus outlines. */
  section :global(.bx--data-table-container) {
    margin-block-start: calc(-1 * var(--cds-spacing-01));
  }

  .failed {
    padding-block: var(--cds-spacing-05);
  }

  /* The text of a ghost button lines up with the text around it. */
  .edge {
    margin-inline: calc(-1 * var(--cds-spacing-05));
  }

  .path {
    flex: 1;
    align-self: center;
    min-inline-size: 0;
    padding-inline: var(--cds-spacing-05);
  }

  :global([dir="rtl"]) .edge :global(svg) {
    transform: scaleX(-1);
  }

  .explorer :global(.active-row a) {
    color: var(--cds-text-primary);
    font-weight: 600;
  }

  section:focus-visible {
    outline: 2px solid var(--cds-focus);
  }

  section:focus:not(:focus-visible) {
    outline: none;
  }
</style>
