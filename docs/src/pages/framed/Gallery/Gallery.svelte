<script>
  import {
    Breakpoint,
    Button,
    CopyButton,
    DescriptionList,
    DescriptionListItem,
    downloadFile,
    Dropdown,
    EmptyState,
    Heading,
    Link,
    Search,
    Section,
    SidePanel,
    SkeletonPlaceholder,
    Stack,
    Text,
    TileGrid,
  } from "carbon-components-svelte";
  import ChevronLeft from "carbon-icons-svelte/lib/ChevronLeft.svelte";
  import ChevronRight from "carbon-icons-svelte/lib/ChevronRight.svelte";
  import Download from "carbon-icons-svelte/lib/Download.svelte";
  import { onMount, tick } from "svelte";
  import { createAddress } from "../../../app-frame-address";
  import { fetchPictures, topics } from "../../../gallery-samples";

  const day = new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeZone: "UTC",
  });
  const count = (n) => `${n} ${n === 1 ? "picture" : "pictures"}`;

  const address = createAddress();
  $: id = $address.get("picture") ?? "";
  $: q = $address.get("q") ?? "";
  $: topic = topics.find(({ id }) => id === $address.get("topic")) ?? topics[0];

  /** @type {import("../../../gallery-samples").Picture[]} */
  let pictures = [];
  /** @type {"loading" | "loaded" | "failed"} */
  let status = "loading";

  async function load() {
    status = "loading";
    try {
      pictures = await fetchPictures();
      status = "loaded";
    } catch {
      status = "failed";
    }
  }

  onMount(load);

  // The search

  /** What is typed. The address follows when the typing stops. */
  let text = "";
  $: follow(q);
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let typing;

  /** The address has no space at the end, but the next word needs it. */
  function follow(q) {
    if (q !== text.trim()) text = q;
  }

  /** In place: Back would otherwise undo it letter by letter. */
  function search(value, wait = 250) {
    text = value;
    clearTimeout(typing);
    typing = setTimeout(() => {
      address.replace(address.with({ q: text.trim() }));
    }, wait);
  }

  $: found = pictures.filter(
    (picture) =>
      (topic.id === "" || picture.topic === topic.id) && has(picture, text),
  );

  /**
   * Each word has to start one: "ice" finds no "price".
   * @param {import("../../../gallery-samples").Picture} picture
   */
  function has({ text, words, places }, search) {
    const all = [text, words, ...places.map(({ text }) => text)]
      .join(" ")
      .toLowerCase()
      .split(/\s+/);
    return search
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .every((word) => all.some((known) => known.startsWith(word)));
  }

  /** A step in the browser's history. */
  function go(changes) {
    clearTimeout(typing);
    address.go(address.with({ q: text.trim(), ...changes }));
  }

  function showAll() {
    text = "";
    go({ topic: "" });
  }

  /** @type {HTMLElement | null} */
  let countRef = null;

  function clear() {
    showAll();
    countRef?.focus();
  }

  // The open picture

  $: picture = pictures.find((picture) => picture.id === id);
  $: index = found.findIndex((picture) => picture.id === id);
  let lastId = "";
  $: if (id) lastId = id;
  $: open = status === "loaded" && id !== "";

  /** @type {HTMLDivElement | null} */
  let gridRef = null;
  let width = 0;
  $: if (open) keepInView(id, width);

  /** The panel leaves the gallery fewer columns, so its tiles move. */
  async function keepInView(_id, _width) {
    await tick();
    gridRef
      ?.querySelector("[aria-current]")
      ?.scrollIntoView({ block: "nearest" });
  }

  /** The tile of the last picture, or the count if it isn't in the results. */
  function returnFocusTo() {
    const last = found.findIndex((picture) => picture.id === lastId);
    return gridRef?.querySelectorAll("button")[last] ?? countRef;
  }

  /** @type {HTMLButtonElement | null} */
  let previousRef = null;
  /** @type {HTMLButtonElement | null} */
  let nextRef = null;
  /** @type {HTMLElement | null} */
  let panelRef = null;

  const step = (by) => go({ picture: found[index + by].id });

  $: isFirst = index <= 0;
  $: isLast = index < 0 || index === found.length - 1;
  $: if (isFirst || isLast) keepFocus();

  /** A button that gets disabled, also by a Back, can't keep the focus. */
  async function keepFocus() {
    const focused = [previousRef, nextRef].find(
      (button) => button && button === document.activeElement,
    );
    await tick();
    if (open && focused?.disabled) focusStep();
  }

  function focusStep() {
    const button = [nextRef, previousRef].find(
      (button) => button && !button.disabled,
    );
    (button ?? panelRef)?.focus();
  }

  /** @type {HTMLDivElement | null} */
  let pictureRef = null;

  /** @type {"sm" | "md" | "lg" | "xlg" | "max" | undefined} */
  let size;
  $: isPhone = size === "sm";
</script>

<Breakpoint bind:size />

<div id="gallery">
  <Section>
    <Stack gap={6}>
      <Stack gap={2}>
        <Heading type="heading-04">Pictures</Heading>
        <Text color="secondary">
          Lanternfield Energy. For letters, the app and the website.
        </Text>
      </Stack>
      <Stack gap={3}>
        <div class="filters">
          <Search
            size="xl"
            labelText="Find a picture or a place"
            placeholder="Find a picture or a place"
            value={text}
            on:input={({ currentTarget }) => search(currentTarget.value)}
            on:clear={() => search("", 0)}
          />
          <Dropdown
            hideLabel
            labelText="Topic"
            size="xl"
            items={topics}
            selectedId={topic.id}
            on:select={({ detail }) => {
              if (detail.selectedId !== topic.id)
                go({ topic: detail.selectedId });
            }}
          />
        </div>
        <div class="count">
          <span bind:this={countRef} role="status" tabindex="-1">
            <bdi>{status === "loaded" ? count(found.length) : ""}</bdi>
          </span>
          {#if text || topic.id}
            <Button size="small" kind="ghost" on:click={clear}>
              Clear filters
            </Button>
          {/if}
        </div>
        <div bind:clientWidth={width}>
          {#if status === "loading"}
            <div class="skeleton">
              {#each Array.from({ length: 24 }, (_, i) => i) as i (i)}
                <div><SkeletonPlaceholder width="100%" height="100%" /></div>
              {/each}
            </div>
          {:else if status === "failed"}
            <EmptyState
              kind="error"
              size="sm"
              align="start"
              titleText="The pictures weren't loaded"
              subtitleText="Try again, or come back later."
              retryText="Try again"
              on:retry={load}
            />
          {:else}
            <TileGrid
              bind:ref={gridRef}
              items={found}
              currentId={id}
              labelText="Pictures"
              hideLabel
              on:click:tile={({ detail }) => {
                if (detail.id !== id) go({ picture: detail.id });
              }}
              let:item
            >
              <svelte:component this={item.component} width="48" height="48" />
              <EmptyState
                slot="empty"
                size="sm"
                align="start"
                titleText={text ? `No picture for “${text}”` : "No pictures"}
                subtitleText="Try another word, or another topic."
              />
            </TileGrid>
          {/if}
        </div>
      </Stack>
    </Stack>
  </Section>
</div>

<SidePanel
  bind:ref={panelRef}
  {open}
  size={isPhone ? "md" : "sm"}
  slideIn={!isPhone}
  selectorPageContent="#gallery"
  titleText={picture ? picture.text : "Not found"}
  {returnFocusTo}
  on:close={({ detail }) => {
    if (detail.trigger !== "programmatic") go({ picture: "" });
  }}
>
  <svelte:fragment slot="headerActions" let:buttonSize>
    <Button
      bind:ref={previousRef}
      kind="ghost"
      size={buttonSize}
      icon={ChevronLeft}
      iconProps={{ class: "bx--icon--mirror-rtl" }}
      iconDescription="Previous picture"
      disabled={isFirst}
      on:click={() => step(-1)}
    />
    <Button
      bind:ref={nextRef}
      kind="ghost"
      size={buttonSize}
      icon={ChevronRight}
      iconProps={{ class: "bx--icon--mirror-rtl" }}
      iconDescription="Next picture"
      disabled={isLast}
      on:click={() => step(1)}
    />
  </svelte:fragment>
  {#if picture}
    <Stack gap={6}>
      <div class="position">
        <span role="status">
          {#if index >= 0}
            <bdi>{index + 1} of {found.length}</bdi>
          {:else}
            Not in these results
          {/if}
        </span>
        {#if index < 0}
          <Button
            size="small"
            kind="ghost"
            on:click={async () => {
              showAll();
              await tick();
              focusStep();
            }}
          >
            {text ? "Clear search" : "All topics"}
          </Button>
        {/if}
      </div>
      <div bind:this={pictureRef} class="picture">
        <svelte:component this={picture.component} width="128" height="128" />
      </div>
      <Stack orientation="horizontal" gap={1}>
        <Button
          size="small"
          kind="tertiary"
          icon={Download}
          on:click={() =>
            downloadFile(
              pictureRef?.querySelector("svg")?.outerHTML,
              `${picture.id}.svg`,
              "image/svg+xml",
            )}
        >
          Download SVG
        </Button>
        <CopyButton
          size="sm"
          text={new URL(address.with({ picture: id }), window.location.href)
            .href}
          iconDescription="Copy link"
        />
      </Stack>
      <DescriptionList>
        <DescriptionListItem term="Topic">
          {topics.find(({ id }) => id === picture.topic)?.text}
        </DescriptionListItem>
        <DescriptionListItem term="Added">
          {day.format(new Date(picture.at))} by {picture.by}
        </DescriptionListItem>
      </DescriptionList>
      <Stack gap={3}>
        <Heading type="heading-compact-01">Used in</Heading>
        {#if picture.places.length > 0}
          <ul class="places">
            {#each picture.places as place (place.kind + place.text)}
              <li>
                <Link href="#{place.text}" on:click={(e) => e.preventDefault()}>
                  {place.text}
                </Link>
                <small>{place.kind}</small>
              </li>
            {/each}
          </ul>
        {:else}
          <Text color="secondary">Nothing yet</Text>
        {/if}
      </Stack>
    </Stack>
  {:else}
    <p>This picture isn't here. Somebody may have replaced it.</p>
  {/if}
</SidePanel>

<style>
  .filters {
    display: grid;
    gap: 1px;
    grid-template-columns: minmax(0, 1fr) 14rem;
  }

  .count {
    align-items: center;
    display: flex;
    font-size: 0.875rem;
    gap: 0.5rem;
    line-height: 1.125rem;
    min-block-size: 2rem;
  }

  .skeleton {
    display: grid;
    gap: 1px;
    grid-template-columns: repeat(auto-fill, minmax(8rem, 1fr));
  }

  .skeleton > div {
    aspect-ratio: 1;
  }

  .position {
    align-items: center;
    display: flex;
    gap: 0.5rem;
    min-block-size: 2rem;
  }

  .picture {
    color: var(--cds-icon-primary);
  }

  .places {
    display: grid;
    gap: 0.5rem;
  }

  .places li {
    align-items: baseline;
    display: flex;
    gap: 1rem;
    justify-content: space-between;
  }

  small {
    color: var(--cds-text-secondary);
    font-size: 0.75rem;
  }

  @media (max-width: 42rem) {
    .filters {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
