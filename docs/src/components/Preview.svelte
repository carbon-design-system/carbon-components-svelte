<script context="module" lang="ts">
  let offscreenObserver: IntersectionObserver | undefined;
</script>

<script lang="ts">
  export let code = "";
  export let src = "";
  export let framed = false;

  import { Button, CodeSnippet, LazyMount } from "carbon-components-svelte";
  import { highlight } from "carbon-components-svelte/syntax";
  import Close from "carbon-icons-svelte/lib/Close.svelte";
  import Launch from "carbon-icons-svelte/lib/Launch.svelte";
  import Maximize from "carbon-icons-svelte/lib/Maximize.svelte";
  import { flushSync, onMount, tick } from "svelte";
  import { codeViewHeight } from "../code-view-height";
  import { queueIdleMount } from "../idle-mount";
  import { eagerContent } from "../router";
  import { theme } from "../store";

  /** Highlighting adds hundreds of elements, so it waits until near. */
  const HIGHLIGHT_MARGIN = "1000px 0px";

  let codeView: HTMLElement;
  let viewer: HTMLElement;
  /** The copy button's elements wait with the highlighting; the code
      isn't copied from far off screen. */
  let nearViewport = false;
  let mounted = false;
  let idle = false;
  let unqueue = () => {};
  /** The example fills most of the window, over the page. */
  let expanded = false;
  let expandButton: HTMLAnchorElement | HTMLButtonElement | null = null;
  /** What `inertPage` made inert, to give back on collapse. */
  let inerted: Element[] = [];

  /**
   * Makes everything but the expanded example and its bar inert, so Tab
   * stays inside: each sibling along the way from the example up to the
   * body. Portals stay live, since the example's menus open in them.
   */
  function inertPage() {
    const keep = (el: Element) =>
      el.matches("[data-portal], [data-floating-portal]") ||
      el.classList.contains("expanded-bar") ||
      el.classList.contains("expanded-backdrop");
    for (let el: Element | null = viewer; el && el !== document.body;) {
      const parent: Element | null = el.parentElement;
      for (const sibling of parent?.children ?? []) {
        if (sibling === el || keep(sibling)) continue;
        if (sibling instanceof HTMLElement && !sibling.inert) {
          sibling.inert = true;
          inerted.push(sibling);
        }
      }
      el = parent;
    }
  }

  function restorePage() {
    for (const el of inerted) (el as HTMLElement).inert = false;
    inerted = [];
  }

  $: if (mounted) unqueue();

  /** A framed example's keys stay in its frame; listen there too. */
  function frameWindow() {
    return viewer?.querySelector("iframe")?.contentWindow ?? null;
  }

  async function expand() {
    expanded = true;
    // An example that hasn't mounted yet mounts now.
    idle = true;
    frameWindow()?.addEventListener("keydown", onKeydown);
    await tick();
    inertPage();
    // The panel, not the close button, whose tooltip would open and take
    // the first Escape.
    viewer?.setAttribute("tabindex", "-1");
    viewer?.focus();
  }

  async function collapse() {
    frameWindow()?.removeEventListener("keydown", onKeydown);
    viewer?.removeAttribute("tabindex");
    restorePage();
    expanded = false;
    await tick();
    expandButton?.focus();
  }

  /** Escape collapses, unless the example used it to close a menu. */
  function onKeydown(event: KeyboardEvent) {
    if (expanded && event.key === "Escape" && !event.defaultPrevented) {
      collapse();
    }
  }

  // The page behind stays put while the example is expanded.
  $: if (typeof document !== "undefined") {
    document.documentElement.classList.toggle("preview-expanded", expanded);
  }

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
      if (expanded) {
        restorePage();
        frameWindow()?.removeEventListener("keydown", onKeydown);
        document.documentElement.classList.remove("preview-expanded");
      }
      if (!framed) {
        offscreenObserver?.unobserve(element);
        element.removeAttribute("data-offscreen");
      }
    };
  });

  $: reservedHeight = codeViewHeight(code);
  $: themedSrcUrl = src ? `${src}?theme=${$theme}` : "";
  $: highlighted = nearViewport ? (highlight(code, "svelte") ?? "") : "";
</script>

<svelte:window on:keydown={onKeydown} />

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
          <Button
            bind:ref={expandButton}
            kind="ghost"
            size="small"
            icon={Maximize}
            iconDescription="Expand preview"
            tooltipPosition="top"
            tooltipAlignment="end"
            on:click={expand}
          ></Button>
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
          class:expanded
          bind:this={viewer}
        >
          <iframe loading="lazy" title={src.split("/").pop()} src={themedSrcUrl}
          ></iframe>
        </div>
        {#if highlighted}{@html highlighted}{:else}{code}{/if}
      </CodeSnippet>
    {:else}
      <CodeSnippet type="multi" {code} hideCopyButton={!nearViewport}>
        <svelte:fragment slot="previewActions">
          <Button
            bind:ref={expandButton}
            kind="ghost"
            size="small"
            icon={Maximize}
            iconDescription="Expand preview"
            tooltipPosition="top"
            tooltipAlignment="end"
            on:click={expand}
          ></Button>
        </svelte:fragment>
        <div
          slot="preview"
          class="preview-viewer"
          class:expanded
          bind:this={viewer}
        >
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
  {#if expanded}
    <!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
    <div class="expanded-backdrop" on:click={collapse}></div>
    <div class="expanded-bar">
      <span class="expanded-label">Preview</span>
      <Button
        kind="ghost"
        size="small"
        icon={Close}
        iconDescription="Close expanded preview"
        tooltipPosition="bottom"
        tooltipAlignment="end"
        on:click={collapse}
      ></Button>
    </div>
  {/if}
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
    /* As tall as the example's own bar: a small button and its border. */
    --expanded-bar-height: calc(var(--cds-spacing-07) + 1px);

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
  .preview-viewer:not(.framed, .expanded):focus-within {
    z-index: 9101;
  }

  .preview-viewer.framed {
    min-height: 20rem;
  }

  @media (min-width: 1920px) {
    .preview-viewer.framed {
      min-height: 32rem;
    }
  }

  /* The snippet draws the frame. */
  .preview-snippet:global(.code-override) {
    border: 0;
  }

  /* Skips laying out and painting code that's off screen. Not on the
     example: containment would clip an overflowing menu. The reserved
     height is the code's rows plus the container's margins. */
  .preview-snippet :global(.bx--snippet-container) {
    content-visibility: auto;
    contain-intrinsic-size: auto
      calc(var(--code-view-height) - 2 * var(--cds-spacing-05));
  }

  /* The iframe fills the example's area. */
  .preview-snippet.framed :global(.bx--snippet__preview-content) {
    padding: 0;
  }

  iframe {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
  }

  /* Expanded: the same element, so the example keeps its state, fixed
     over 95% of the window and above the site header (10000). The bar
     with the close button sits over its top edge. */
  .preview-viewer.expanded {
    position: fixed;
    z-index: 10003;
    inset: 2.5vh 2.5vw;
    overflow: auto;
    padding-top: var(--expanded-bar-height);
    background-color: var(--cds-layer-background);
    box-shadow: 0 var(--cds-spacing-02) var(--cds-spacing-06) var(--cds-shadow);
  }

  .preview-viewer.expanded:focus {
    outline: 0;
  }

  /* The example's usual padding, below the bar. */
  .preview-viewer.expanded:not(.framed) {
    padding: calc(var(--expanded-bar-height) + var(--cds-spacing-06))
      var(--cds-spacing-05) var(--cds-spacing-06);
  }

  .preview-viewer.expanded iframe {
    top: var(--expanded-bar-height);
    height: calc(100% - var(--expanded-bar-height));
  }

  .expanded-backdrop {
    position: fixed;
    z-index: 10002;
    inset: 0;
    background-color: var(--cds-overlay);
  }

  .expanded-bar {
    position: fixed;
    z-index: 10004;
    top: 2.5vh;
    right: 2.5vw;
    left: 2.5vw;
    display: flex;
    align-items: center;
    height: var(--expanded-bar-height);
    padding-inline-start: var(--cds-spacing-05);
    border-bottom: 1px solid var(--cds-border-subtle);
    background-color: var(--cds-layer);
  }

  .expanded-label {
    flex: 1;
    color: var(--cds-text-secondary);
    font-size: var(--cds-label-01-font-size);
    letter-spacing: var(--cds-label-01-letter-spacing);
  }

  :global(html.preview-expanded) {
    overflow: hidden;
  }

  /* An expanded example's menus and tooltips open over it. */
  :global(html.preview-expanded [data-floating-portal]) {
    z-index: 10005 !important;
  }
</style>
