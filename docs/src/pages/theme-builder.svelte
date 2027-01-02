<script lang="ts">
  import {
    Box,
    Button,
    Content,
    createTheme,
    Dropdown,
    FluidForm,
    ImageCompare,
    Modal,
    Swatch,
    Tab,
    TabContent,
    Tabs,
    Text,
    TextInput,
  } from "carbon-components-svelte";
  import {
    type CarbonTheme,
    themes,
  } from "carbon-components-svelte/src/Theme/Theme.svelte";
  import { parseHex } from "carbon-components-svelte/src/utils/color-contrast.js";
  import Checkmark from "carbon-icons-svelte/lib/Checkmark.svelte";
  import CheckmarkFilled from "carbon-icons-svelte/lib/CheckmarkFilled.svelte";
  import Download from "carbon-icons-svelte/lib/Download.svelte";
  import LinkIcon from "carbon-icons-svelte/lib/Link.svelte";
  import { onMount, tick } from "svelte";
  import BuilderSection from "../components/BuilderSection.svelte";
  import CodeBlock from "../components/CodeBlock.svelte";
  import DocCodeBox from "../components/DocCodeBox.svelte";
  import TokenOverrides from "../components/TokenOverrides.svelte";
  import {
    type BuilderState,
    carbon,
    createThemeSnippet,
    ownFonts,
    parseBuilderState,
    presets,
    serializeBuilderState,
    shapes,
    themeFaults,
    themeOptions,
    themeSnippet,
    tokenValue,
    wordsOf,
  } from "../theme-builder";
  import { addFonts, type FontKey, fonts, looks } from "../theme-looks";

  const previews = [
    { name: "Page", src: "/framed/ThemeBuilder/ThemePreview" },
    { name: "States", src: "/framed/ThemeBuilder/ThemeStates" },
  ];
  const themeKeys = Object.keys(themes) as CarbonTheme[];

  const starts = presets.map(({ name, state }) => {
    const result = createTheme(themeOptions(state));
    const style = {
      "--start-background": tokenValue(result, "background"),
      "--start-text": tokenValue(result, "text-primary"),
      "--start-quiet": tokenValue(result, "text-secondary"),
      "--start-edge": tokenValue(result, "border-strong"),
      "--start-brand": tokenValue(result, "button-primary"),
      "--start-radius": tokenValue(result, "--ccs-radius-control"),
      "--start-font":
        result.tokens["--ccs-font-heading"] ??
        result.tokens["--ccs-font-sans"] ??
        "inherit",
    };
    return {
      name,
      state,
      link: serializeBuilderState(state),
      style: Object.entries(style)
        .filter(([, value]) => value !== "transparent")
        .map(([key, value]) => `${key}: ${value}`)
        .join("; "),
    };
  });

  const colorFields = [
    { key: "brand", label: "Brand" },
    { key: "neutral", label: "Tint of the grays" },
    { key: "mark", label: "Links and focus" },
  ] as const;

  const themeItems = themeKeys.map((id) => ({ id, text: themes[id] }));
  const fontItems = Object.entries(fonts).map(([id, { text }]) => ({
    id: id as FontKey,
    text,
  }));
  $: shapeItems = shapes
    .map((shape) => ({
      ...shape,
      items: wordsOf(shape, state.look).map((id) => ({
        id,
        text:
          id === "look" && state.look ? looks[state.look].name : capitalize(id),
      })),
    }))
    .filter(({ items }) => items.length > 1);
  const capitalize = (word: string) =>
    word.charAt(0).toUpperCase() + word.slice(1).replace("-", " ");

  // The fields write into the state, and a preset has to stay as it is.
  const copyOf = (preset: BuilderState): BuilderState => ({
    ...preset,
    overrides: { ...preset.overrides },
  });

  let state = copyOf(carbon);
  let drafts: Record<string, string> = {};

  const isColor = (value: string) => parseHex(value.trim()) !== null;
  $: invalid = {
    brand: !isColor(state.brand),
    neutral: state.neutral.trim() !== "" && !isColor(state.neutral),
    mark: state.mark.trim() !== "" && !isColor(state.mark),
  };
  $: isValid = !(invalid.brand || invalid.neutral || invalid.mark);

  // Keep the last valid theme while a color is being typed.
  let options = themeOptions(carbon);
  $: if (isValid) options = themeOptions(state);
  $: result = createTheme(options);
  $: link = serializeBuilderState(state);
  $: toLoad = ownFonts(state);

  // Text can be read on every page, so it can also mark things.
  $: faults = themeFaults(result);
  $: mark = tokenValue(result, "text-primary");
  // It can be any CSS color while a token is being typed.
  $: left = isColor(mark)
    ? themeFaults(createTheme({ ...options, mark })).length
    : faults.length;

  const frames: HTMLIFrameElement[] = [];
  let compare = false;
  let exporting = false;
  let preview = 0;
  /** On a phone, the controls are a tab before the previews. */
  let view = 0;

  function showView(index: number) {
    view = index;
    if (index > 0) preview = index - 1;
  }

  function send(frame: HTMLIFrameElement | undefined, tokens: object) {
    frame?.contentWindow?.postMessage(
      { type: "theme-preview", theme: result.theme, tokens },
      window.location.origin,
    );
  }

  /** The first frame has the theme, the second one Carbon's. */
  function sendAll() {
    send(frames[0], result.tokens);
    send(frames[1], {});
  }

  function receive({ origin, data }: MessageEvent) {
    if (origin === location.origin && data?.type === "theme-preview-ready") {
      sendAll();
    }
  }

  $: if (result && typeof window !== "undefined") sendAll();

  let copied = false;
  let copiedTimeout: ReturnType<typeof setTimeout> | undefined;

  onMount(() => {
    addFonts();
    const params = new URLSearchParams(window.location.search);
    state = { ...state, ...parseBuilderState(params, themeKeys) };
    return () => clearTimeout(copiedTimeout);
  });

  let contrastSection: BuilderSection;
  let tokensSection: BuilderSection;

  /** A button that has nothing left to do leaves the page. */
  async function keepFocus(section: BuilderSection) {
    await tick();
    if (document.activeElement === document.body) section.focus();
  }

  async function copyLink() {
    // Write the URL without a route change, so the page keeps its scroll.
    history.replaceState(history.state, "", `?${link}`);
    await navigator.clipboard.writeText(window.location.href);
    copied = true;
    clearTimeout(copiedTimeout);
    copiedTimeout = setTimeout(() => (copied = false), 2000);
  }
</script>

<svelte:head>
  <title>Theme builder · Carbon Components Svelte</title>
  <meta
    name="description"
    content="Change the colors, corners, size and fonts of a whole app, check the contrast, and copy the theme."
  />
</svelte:head>

<svelte:window on:message={receive} />

<Content class="theme-builder">
  <div class="bar">
    <Text tag="h1" type="heading-compact-01" color="primary">Theme builder</Text
    >
    <div class="bar-previews">
      <Tabs
        selected={preview}
        on:change={({ detail }) => {
          preview = detail;
          if (view > 0) view = detail + 1;
        }}
      >
        {#each previews as { name } (name)}
          <Tab label={name} />
        {/each}
      </Tabs>
    </div>
    <div class="bar-actions">
      <Button
        kind="ghost"
        size="field"
        on:click={() => {
          compare = !compare;
          showView(preview + 1);
        }}
      >
        {compare ? "Stop comparing" : "Compare with Carbon"}
      </Button>
      <Button
        kind="ghost"
        size="field"
        icon={copied ? Checkmark : LinkIcon}
        disabled={!isValid}
        on:click={copyLink}
      >
        {copied ? "Link copied" : "Copy link"}
      </Button>
      <Button
        size="field"
        icon={Download}
        on:click={() => {
          exporting = true;
        }}
      >
        Export
      </Button>
      <span class="bx--visually-hidden" role="status">
        {copied ? "Link copied" : ""}
      </span>
    </div>
  </div>

  <div class="views">
    <Tabs
      type="container"
      fullWidth
      selected={view}
      on:change={({ detail }) => showView(detail)}
    >
      <Tab label="Look" />
      {#each previews as { name } (name)}
        <Tab label={name} />
      {/each}
    </Tabs>
  </div>

  <div class="builder" class:preview-only={view > 0}>
    <div class="controls">
      <BuilderSection title="Start from">
        <div class="starts" role="group" aria-label="Start from">
          {#each starts as start (start.name)}
            <button
              type="button"
              class="start"
              style={start.style}
              aria-pressed={start.link === link}
              on:click={() => {
                state = copyOf(start.state);
                drafts = {};
              }}
            >
              <span class="start-text" aria-hidden="true">Aa</span>
              <span class="start-brand"></span>
              <span class="start-name">{start.name}</span>
            </button>
          {/each}
        </div>
      </BuilderSection>

      <BuilderSection title="Colors and fonts">
        <FluidForm on:submit={(e) => e.preventDefault()}>
          <div class="pairs">
            <Dropdown
              labelText="Base theme"
              items={themeItems}
              bind:selectedId={state.theme}
            />
            {#each colorFields as { key, label } (key)}
              <div class="color">
                <TextInput
                  labelText={label}
                  placeholder="None"
                  spellcheck="false"
                  invalid={invalid[key]}
                  invalidText="Such as #0f62fe"
                  bind:value={state[key]}
                />
                {#if !invalid[key]}
                  <label class="color-swatch">
                    <Swatch
                      cssColor={state[key].trim() ||
                        tokenValue(
                          result,
                          key === "mark" ? "link-primary" : "border-strong",
                        )}
                    />
                    <input
                      class="bx--visually-hidden"
                      type="color"
                      aria-label="Pick: {label}"
                      value={state[key].trim() || "#0f62fe"}
                      on:input={(e) => {
                        state[key] = e.currentTarget.value;
                      }}
                    />
                  </label>
                {/if}
              </div>
            {/each}
            <Dropdown
              labelText="Text"
              items={fontItems}
              bind:selectedId={state.font}
            />
            <Dropdown
              labelText="Headings"
              items={fontItems}
              bind:selectedId={state.heading}
            />
          </div>
        </FluidForm>
      </BuilderSection>

      <BuilderSection title="Shape">
        <FluidForm on:submit={(e) => e.preventDefault()}>
          <div class="pairs">
            {#each shapeItems as { key, label, items } (key)}
              <Dropdown
                labelText={label}
                {items}
                selectedId={state.shape[key]}
                on:select={({ detail }) => {
                  state.shape = {
                    ...state.shape,
                    [key]: String(detail.selectedId),
                  };
                }}
              />
            {/each}
          </div>
        </FluidForm>
      </BuilderSection>

      <BuilderSection
        bind:this={contrastSection}
        title={faults.length > 0 ? "Hard to see" : "Contrast"}
        count={faults.length}
      >
        <svelte:fragment slot="action">
          {#if left < faults.length}
            <Button
              kind="ghost"
              size="small"
              on:click={() => {
                state.mark = mark;
                keepFocus(contrastSection);
              }}
            >
              {left === 0 ? "Fix all" : `Fix ${faults.length - left}`}
            </Button>
          {/if}
        </svelte:fragment>
        {#if faults.length > 0}
          <ul class="faults">
            {#each faults as fault (fault.name + fault.measure)}
              <li>
                {#if fault.color}
                  <span
                    class="fault-sample"
                    aria-hidden="true"
                    style:color={fault.color}
                    style:background={fault.background}
                  >
                    Aa
                  </span>
                {/if}
                <Text tag="span" type="body-compact-01" color="primary">
                  {fault.name}
                </Text>
                <Text
                  tag="span"
                  type="body-compact-01"
                  color="error"
                  class="fault-measure"
                >
                  {fault.measure}
                </Text>
              </li>
            {/each}
          </ul>
        {:else}
          <div class="fine">
            <CheckmarkFilled class="fine-icon" />
            <Text type="body-compact-01" color="secondary">
              Text, fields and focus are easy to see
            </Text>
          </div>
        {/if}
      </BuilderSection>

      <BuilderSection
        bind:this={tokensSection}
        title="Tokens"
        count={Object.keys(state.overrides).length}
      >
        <svelte:fragment slot="action">
          {#if Object.keys({ ...state.overrides, ...drafts }).length > 0}
            <Button
              kind="ghost"
              size="small"
              on:click={() => {
                state.overrides = {};
                drafts = {};
                keepFocus(tokensSection);
              }}
            >
              Reset
            </Button>
          {/if}
        </svelte:fragment>
        <Box padding={5}>
          <TokenOverrides
            theme={state.theme}
            derived={result.tokens}
            bind:overrides={state.overrides}
            bind:drafts
          />
        </Box>
      </BuilderSection>
    </div>

    <div class="preview">
      <!-- A new frame: another `src` in the same one is a step for Back. -->
      {#key preview}
        {#if compare}
          <ImageCompare
            hideLabels
            beforeText="Carbon"
            afterText="Your theme"
            labelText="Carbon and your theme"
          >
            <iframe
              slot="before"
              title="Preview in Carbon"
              src={previews[preview].src}
              bind:this={frames[1]}
            ></iframe>
            <iframe
              slot="after"
              title="Preview in your theme"
              src={previews[preview].src}
              bind:this={frames[0]}
            ></iframe>
          </ImageCompare>
        {:else}
          <iframe
            title="Preview"
            src={previews[preview].src}
            bind:this={frames[0]}
          ></iframe>
        {/if}
      {/key}
    </div>
  </div>
</Content>

<Modal
  passiveModal
  lazy
  modalHeading="Export"
  hasScrollingContent
  bind:open={exporting}
>
  {#if toLoad.length > 0}
    <Box paddingBottom={5}>
      <Text type="body-compact-01" color="secondary">
        Your app has to load {toLoad.join(" and ")}
      </Text>
    </Box>
  {/if}
  <Tabs>
    <Tab label="createTheme" />
    <Tab label="Theme" />
    <Tab label="CSS" />
    <svelte:fragment slot="content">
      <TabContent flush class="doc-code-tab">
        <DocCodeBox>
          <CodeBlock
            language="javascript"
            expanded
            code={createThemeSnippet(options)}
          />
        </DocCodeBox>
      </TabContent>
      <TabContent flush class="doc-code-tab">
        <DocCodeBox>
          <CodeBlock language="svelte" expanded code={themeSnippet(result)} />
        </DocCodeBox>
      </TabContent>
      <TabContent flush class="doc-code-tab">
        <DocCodeBox>
          <CodeBlock language="css" expanded code={result.css()} />
        </DocCodeBox>
      </TabContent>
    </svelte:fragment>
  </Tabs>
</Modal>

<style>
  :global(.bx--content.theme-builder) {
    display: flex;
    flex-direction: column;
    padding: 0;
    block-size: calc(100dvh - 3rem);
    min-block-size: 30rem;
  }

  .bar {
    display: grid;
    flex: none;
    align-items: center;
    background-color: var(--cds-layer);
    grid-template-columns: 22rem 1fr auto;
    border-block-end: 1px solid var(--cds-border-subtle);
  }

  .bar > :global(h1) {
    padding-inline-start: var(--cds-spacing-05);
  }

  .bar-previews {
    align-self: end;
  }

  .bar-actions {
    display: flex;
  }

  .views {
    display: none;
  }

  .builder {
    display: grid;
    flex: 1;
    grid-template-columns: 22rem minmax(0, 1fr);
    min-block-size: 0;
  }

  .controls {
    overflow-y: auto;
    border-inline-end: 1px solid var(--cds-border-subtle);
  }

  .starts {
    display: grid;
    gap: var(--cds-spacing-03);
    grid-template-columns: repeat(3, 1fr);
    padding: var(--cds-spacing-05);
  }

  .start {
    display: grid;
    align-items: center;
    padding: var(--cds-spacing-03);
    border: 1px solid var(--start-edge);
    background-color: var(--start-background);
    border-radius: var(--start-radius, 0);
    color: var(--start-text);
    column-gap: var(--cds-spacing-03);
    cursor: pointer;
    grid-template-columns: 1fr auto;
    text-align: start;
  }

  .start[aria-pressed="true"] {
    outline: 2px solid var(--cds-border-inverse);
    outline-offset: 1px;
  }

  .start:focus-visible {
    outline: 2px solid var(--cds-focus);
    outline-offset: 1px;
  }

  /* The heaviest weight that the font has. */
  .start-text {
    font-family: var(--start-font);
    font-size: 1.125rem;
    font-synthesis: none;
    font-weight: 700;
    line-height: 1.25rem;
  }

  .start-brand {
    background-color: var(--start-brand);
    block-size: 0.875rem;
    border-radius: var(--start-radius, 0);
    inline-size: 1.75rem;
  }

  .start-name {
    color: var(--start-quiet);
    font-size: 0.75rem;
    grid-column: 1 / -1;
    line-height: 1rem;
  }

  .pairs {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .color {
    position: relative;
  }

  .color-swatch {
    position: absolute;
    display: flex;
    cursor: pointer;
    inset-block-end: 0.875rem;
    inset-inline-end: var(--cds-spacing-05);
  }

  .color-swatch:focus-within {
    outline: 2px solid var(--cds-focus);
    outline-offset: 1px;
  }

  .faults li {
    display: grid;
    align-items: center;
    block-size: 2.5rem;
    gap: var(--cds-spacing-04);
    grid-template-columns: auto 1fr auto;
    padding-inline: var(--cds-spacing-05);
  }

  .faults li + li {
    border-block-start: 1px solid var(--cds-border-subtle);
  }

  .fault-sample {
    border: 1px solid var(--cds-border-subtle);
    font-size: 0.875rem;
    line-height: 1.125rem;
    font-weight: 600;
    padding: 0.125rem 0.375rem;
  }

  .faults :global(.fault-measure) {
    font-variant-numeric: tabular-nums;
    grid-column: -2;
  }

  .fine {
    display: flex;
    align-items: center;
    block-size: 2.5rem;
    gap: var(--cds-spacing-03);
    padding-inline: var(--cds-spacing-05);
  }

  .fine :global(.fine-icon) {
    fill: var(--cds-support-success);
  }

  .preview {
    position: relative;
    min-block-size: 0;
  }

  .preview iframe {
    display: block;
    border: 0;
    block-size: 100%;
    inline-size: 100%;
  }

  .preview :global(.bx--image-compare),
  .preview :global(.bx--image-compare > .bx--aspect-ratio) {
    position: absolute;
    inset: 0;
  }

  /* The divider takes the pointer. */
  .preview :global(.bx--image-compare iframe) {
    pointer-events: none;
  }

  /* The tabs no longer start at the preview: the buttons need the room. */
  @media (max-width: 56.23rem) {
    .bar {
      grid-template-columns: auto 1fr auto;
    }
  }

  @media (max-width: 41.98rem) {
    .bar {
      grid-template-columns: 1fr auto;
    }

    .bar-previews {
      display: none;
    }

    .bar-actions :global(.bx--btn--ghost) {
      display: none;
    }

    .views {
      display: block;
    }

    .builder {
      grid-template-columns: minmax(0, 1fr);
    }

    .builder:not(.preview-only) .preview,
    .preview-only .controls {
      display: none;
    }

    .controls {
      border-inline-end: 0;
    }
  }
</style>
