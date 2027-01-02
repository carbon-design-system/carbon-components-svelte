<script context="module" lang="ts">
  /** An example that sets or switches the theme would look the same in all. */
  const SETS_THEME = /<Theme\w*\b|\bcreateTheme\b/;

  let offscreenObserver: IntersectionObserver | undefined;
</script>

<script lang="ts">
  export let code = "";
  export let src = "";
  export let framed = false;
  /** The example is a whole app, shown at the width of a desktop or a phone. */
  export let app = false;

  import {
    Button,
    CodeSnippet,
    LazyMount,
    Text,
    ThemeZone,
  } from "carbon-components-svelte";
  import { themes } from "carbon-components-svelte/src/Theme/Theme.svelte";
  import { highlight } from "carbon-components-svelte/syntax";
  import ColorSwitch from "carbon-icons-svelte/lib/ColorSwitch.svelte";
  import Laptop from "carbon-icons-svelte/lib/Laptop.svelte";
  import Launch from "carbon-icons-svelte/lib/Launch.svelte";
  import Mobile from "carbon-icons-svelte/lib/Mobile.svelte";
  import { flushSync, onMount } from "svelte";
  import { codeViewHeight } from "../code-view-height";
  import { queueIdleMount } from "../idle-mount";
  import { eagerContent } from "../router";
  import { DOC_THEMES, theme } from "../store";
  import PreviewFrame from "./PreviewFrame.svelte";

  /** Highlighting adds hundreds of elements, so it waits until near. */
  const HIGHLIGHT_MARGIN = "1000px 0px";

  let codeView: HTMLElement;
  let viewer: HTMLElement;
  /** The copy button's elements wait with the highlighting; the code
      isn't copied from far off screen. */
  let nearViewport = false;
  let mounted = false;
  let idle = false;
  let allThemes = false;
  /** On a phone, only the app's phone width fits. */
  let innerWidth = 0;
  let phone = false;
  let unqueue = () => {};

  $: if (mounted) unqueue();

  onMount(() => {
    // `bind:this` lives in CodeSnippet's slot, which can tear down first
    // and null `viewer` before this cleanup runs.
    const element = viewer;
    if (!framed) {
      offscreenObserver ??= new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            entry.target.toggleAttribute(
              "data-offscreen",
              !entry.isIntersecting,
            );
          }
        },
        { rootMargin: "200px 0px" },
      );
      offscreenObserver.observe(element);
    }
    if (!framed && !mounted) {
      unqueue = queueIdleMount(element, () => {
        idle = true;
        flushSync();
      });
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        nearViewport = true;
        observer.disconnect();
      },
      { rootMargin: HIGHLIGHT_MARGIN },
    );
    observer.observe(codeView);
    return () => {
      observer.disconnect();
      unqueue();
      if (!framed) {
        offscreenObserver?.unobserve(element);
        element.removeAttribute("data-offscreen");
      }
    };
  });

  $: fitsDesktop = innerWidth >= 672;
  let device: "desktop" | "phone" | undefined;
  $: if (app) device = phone || !fitsDesktop ? "phone" : "desktop";
  $: reservedHeight = codeViewHeight(code);
  $: name = src.split("/").pop() ?? "";
  $: highlighted = nearViewport ? (highlight(code, "svelte") ?? "") : "";
</script>

<svelte:window bind:innerWidth />

<div class="preview">
  <div
    class="code-override preview-snippet"
    class:framed
    style:--code-view-height={reservedHeight}
    bind:this={codeView}
  >
    {#if framed}
      <CodeSnippet type="multi" {code} hideCopyButton={!nearViewport}>
        <svelte:fragment slot="previewActions">
          {#if app && fitsDesktop}
            <Button
              kind="ghost"
              size="small"
              icon={Laptop}
              iconDescription="Desktop width"
              tooltipPosition="top"
              tooltipAlignment="end"
              isSelected={!phone}
              on:click={() => (phone = false)}
            ></Button>
            <Button
              kind="ghost"
              size="small"
              icon={Mobile}
              iconDescription="Phone width"
              tooltipPosition="top"
              tooltipAlignment="end"
              isSelected={phone}
              on:click={() => (phone = true)}
            ></Button>
          {/if}
          {#if !SETS_THEME.test(code)}
            <Button
              kind="ghost"
              size="small"
              icon={ColorSwitch}
              iconDescription="All themes"
              tooltipPosition="top"
              tooltipAlignment="end"
              isSelected={allThemes}
              on:click={() => (allThemes = !allThemes)}
            ></Button>
          {/if}
          <Button
            kind="ghost"
            target="_blank"
            size="small"
            href={src}
            icon={Launch}
            iconDescription="Isolated preview"
            tooltipPosition="top"
            tooltipAlignment="end"
          ></Button>
        </svelte:fragment>
        <div
          slot="preview"
          class="preview-viewer framed"
          class:all-themes={allThemes}
          bind:this={viewer}
        >
          {#if allThemes}
            {#each DOC_THEMES as id (id)}
              <ThemeZone theme={id}>
                <div class="theme-name">
                  <Text type="heading-compact-01">{themes[id]}</Text>
                </div>
                <PreviewFrame
                  title="{name}, {themes[id]}"
                  src="{src}?theme={id}"
                  {device}
                />
              </ThemeZone>
            {/each}
          {:else}
            <PreviewFrame title={name} src="{src}?theme={$theme}" {device} />
          {/if}
        </div>
        {#if highlighted}{@html highlighted}{:else}{code}{/if}
      </CodeSnippet>
    {:else}
      <CodeSnippet type="multi" {code} hideCopyButton={!nearViewport}>
        <div slot="preview" class="preview-viewer" bind:this={viewer}>
          <!-- Mounting near the viewport halves a long page's load time. -->
          <LazyMount
            rootMargin="1200px"
            estimatedHeight={64}
            eager={$eagerContent || idle}
            bind:mounted
          >
            <slot />
          </LazyMount>
        </div>
        {#if highlighted}{@html highlighted}{:else}{code}{/if}
      </CodeSnippet>
    {/if}
  </div>
</div>

<style>
  /* 293 looping animations on DataTable's page cost a third of the main
     thread at rest. */
  .preview-viewer:global([data-offscreen]) :global(*),
  .preview-viewer:global([data-offscreen]) :global(*::before),
  .preview-viewer:global([data-offscreen]) :global(*::after) {
    animation-play-state: paused;
  }

  .preview {
    margin-bottom: var(--cds-spacing-09);
    margin-inline: calc(-1 * var(--cds-spacing-05));
  }

  @media (max-width: 41.98rem) {
    .preview {
      margin-left: 0;
      margin-right: 0;
    }
  }

  .preview-viewer {
    position: relative;
    /* Above side nav, below portals. */
    z-index: 9100;
  }

  @media (max-width: 65.98rem) {
    .preview-viewer {
      z-index: auto;
    }
  }

  /* Every viewer shares one z-index, so a later one paints over an open
     menu or calendar that overflows the one in use. Lift that one. */
  .preview-viewer:not(.framed):focus-within {
    z-index: 9101;
  }

  .all-themes {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(42rem, 100%), 1fr));
  }

  .theme-name {
    padding: var(--cds-spacing-05);
  }

  /* The snippet draws the frame. */
  .preview-snippet:global(.code-override) {
    border: 0;
  }

  /* Skips laying out and painting code that's off screen. Not on the
     example: containment would clip an overflowing menu. The reserved
     height is the code's rows plus the container's margins. */
  .preview-snippet > :global(.bx--snippet-container) {
    content-visibility: auto;
    contain-intrinsic-size: auto
      calc(var(--code-view-height) - 2 * var(--cds-spacing-05));
  }

  /* The iframe fills the example's area. */
  .preview-snippet.framed :global(.bx--snippet__preview-content) {
    padding: 0;
  }
</style>
