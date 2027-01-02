<script>
  /**
   * @restProps {div}
   * @event {{ view: import("../utils/image-view.js").ImageView }} change Fires when the user moves or zooms.
   * @event {{ mark: import("../utils/image-view.js").ImageMark }} select Fires when the user presses a mark.
   * @event {null} load
   * @event {null} error
   * @slot {{}} actions - Buttons at the end of the bar.
   */

  /** Specify the image source */
  export let src = "";

  /** Specify the image alt text. It also names the frame that takes the keys. */
  export let alt = "";

  /**
   * Specify what is in view: the point in the middle, as shares of the
   * picture, and the zoom. A `zoom` of 1 shows the whole picture. Viewers
   * bound to the same view move together.
   * @type {import("../utils/image-view.js").ImageView}
   * @bindable writable
   */
  export let view = { x: 0.5, y: 0.5, zoom: 1 };

  /** Specify the largest zoom */
  export let maxZoom = 8;

  /**
   * Specify the marked places, as shares of the picture. Pressing one goes
   * there.
   * @type {ReadonlyArray<import("../utils/image-view.js").ImageMark>}
   */
  export let marks = [];

  /**
   * Specify the aspect ratio of the frame, as `AspectRatio` takes it. The
   * whole picture fits into it.
   * @type {"2x1" | "2x3" | "16x9" | "4x3" | "1x1" | "3x4" | "3x2" | "9x16" | "1x2" | `${number}x${number}`}
   */
  export let ratio = "16x9";

  /**
   * Set to `true` to hide the bar, for example on the second of two viewers
   * that move together. The keys still work.
   */
  export let hideToolbar = false;

  /** Set to `true` to hide the map that shows what part is in view */
  export let hideMap = false;

  /** Specify the text of the button that zooms in */
  export let zoomInText = "Zoom in";

  /** Specify the text of the button that zooms out */
  export let zoomOutText = "Zoom out";

  /** Specify the text of the button that shows the whole picture */
  export let resetText = "Show the whole picture";

  /** Specify what screen readers read for the list of marks */
  export let marksText = "Marks";

  /** Specify what screen readers read about the keys */
  export let keysText =
    "Arrow keys move, plus and minus zoom, 0 shows the whole picture";

  /**
   * Specify the locale of the percentage. English when unset.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Obtain a reference to the HTML element.
   * @bindable readonly
   * @type {null | HTMLDivElement}
   */
  export let ref = null;

  import { createEventDispatcher, onMount, tick } from "svelte";
  import AspectRatio from "../AspectRatio/AspectRatio.svelte";
  import Button from "../Button/Button.svelte";
  import BuiltinFitToScreen from "../icons/FitToScreen.svelte";
  import BuiltinZoomIn from "../icons/ZoomIn.svelte";
  import BuiltinZoomOut from "../icons/ZoomOut.svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { hasModifierKey } from "../utils/has-modifier-key.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { createIdScope } from "../utils/id-scope.js";
  import { imageGestures } from "../utils/image-gestures.js";
  import {
    clampView,
    isMarkInView,
    panView,
    placeImage,
    stepZoom,
    viewMark,
    zoomView,
  } from "../utils/image-view.js";
  import { getNumberFormatter } from "../utils/intl-formatter-cache.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { observeResize } from "../utils/shared-observer.js";

  const localeContext = getLocaleContext();

  // How far an arrow key moves, as a share of the frame.
  const KEY_STEP = 0.1;
  const KEY_LARGE_STEP = 0.5;

  /** @type {Record<string, [number, number]>} */
  const ARROWS = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
  };

  const dispatch = createEventDispatcher();
  const announcer = createAnnouncerChannel(() => ref);
  const idPrefix = createIdScope($$restProps.id, "image-viewer");
  const {
    FitToScreen = BuiltinFitToScreen,
    ZoomIn = BuiltinZoomIn,
    ZoomOut = BuiltinZoomOut,
  } = getIconContext();

  /** @type {null | HTMLDivElement} */
  let stage = null;
  /** @type {null | HTMLImageElement} */
  let image = null;
  let width = 0;
  let height = 0;
  /** Width by height of the picture, 0 until it has loaded. */
  let imageRatio = 0;

  onMount(() => {
    const disconnect = announcer.connect();
    // It may have loaded before the listener was there.
    if (image?.complete) readRatio();
    const stop = stage
      ? observeResize(stage, ({ contentRect }) => {
          width = contentRect.width;
          height = contentRect.height;
        })
      : undefined;
    return () => {
      disconnect();
      stop?.();
    };
  });

  function readRatio() {
    if (!image?.naturalWidth || !image.naturalHeight) return;
    imageRatio = image.naturalWidth / image.naturalHeight;
  }

  $: frame = { width, height, ratio: imageRatio, maxZoom };
  $: ready = width > 0 && height > 0 && imageRatio > 0;
  $: shown = ready ? clampView(view, frame) : view;
  $: place = ready ? placeImage(shown, frame) : undefined;
  $: effectiveLocale = locale ?? $localeContext.locale ?? "en";
  $: percent = getNumberFormatter(effectiveLocale, {
    style: "percent",
    maximumFractionDigits: 0,
  });
  $: zoomText = percent.format(shown.zoom);
  $: zoomedIn = shown.zoom > 1;
  $: style = place
    ? `left: ${place.left}px; top: ${place.top}px; width: ${place.width}px; height: ${place.height}px`
    : undefined;
  $: visiblePart = place
    ? {
        left: Math.max(0, -place.left / place.width),
        top: Math.max(0, -place.top / place.height),
        width: Math.min(1, width / place.width),
        height: Math.min(1, height / place.height),
      }
    : undefined;

  /** @param {import("../utils/image-view.js").ImageView} next */
  function show(next) {
    if (next.x === shown.x && next.y === shown.y && next.zoom === shown.zoom) {
      return;
    }
    const zoomed = next.zoom !== shown.zoom;
    view = next;
    dispatch("change", { view: next });
    if (zoomed)
      announcer.announce(percent.format(next.zoom), { debounce: 300 });
  }

  /** @param {1 | -1} direction */
  function step(direction) {
    if (!ready) return;
    show(zoomView(shown, stepZoom(shown.zoom, direction, maxZoom), frame));
  }

  function reset() {
    show({ x: 0.5, y: 0.5, zoom: 1 });
  }

  /** @param {() => void} action */
  async function press(action) {
    const button = document.activeElement;
    action();
    await tick();
    // A button that is disabled at the end of the range drops the focus.
    if (button?.matches(":disabled")) stage?.focus();
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    if (hasModifierKey(event) || !ready) return;
    const arrow = ARROWS[event.key];
    if (arrow) {
      // The whole picture is in view, so the arrows scroll the page.
      if (!zoomedIn) return;
      const share = event.shiftKey ? KEY_LARGE_STEP : KEY_STEP;
      show(
        panView(
          shown,
          arrow[0] * width * share,
          arrow[1] * height * share,
          frame,
        ),
      );
    } else if (event.key === "+" || event.key === "=") {
      step(1);
    } else if (event.key === "-" || event.key === "_") {
      step(-1);
    } else if (event.key === "0") {
      reset();
    } else {
      return;
    }
    event.preventDefault();
  }

  /** @param {import("../utils/image-view.js").ImageMark} mark */
  function goTo(mark) {
    if (ready) show(viewMark(mark, frame));
    dispatch("select", { mark });
  }

  /** @param {import("../utils/image-view.js").ImageMark} mark */
  function reveal(mark) {
    if (!ready || isMarkInView(mark, shown, frame)) return;
    const { x, y, zoom } = viewMark(mark, frame);
    show(clampView({ x, y, zoom: Math.min(zoom, shown.zoom) }, frame));
  }

  function keepInPlace() {
    // The browser scrolls the frame to a mark that gets the focus.
    stage?.scrollTo(0, 0);
  }
</script>

<div bind:this={ref} {...$$restProps} class:bx--image-viewer={true}>
  {#if !hideToolbar}
    <div class:bx--image-viewer__toolbar={true}>
      <Button
        kind="ghost"
        size="small"
        icon={ZoomOut}
        iconDescription={zoomOutText}
        disabled={!zoomedIn}
        on:click={() => press(() => step(-1))}
      />
      <span class:bx--image-viewer__zoom={true}>{zoomText}</span>
      <Button
        kind="ghost"
        size="small"
        icon={ZoomIn}
        iconDescription={zoomInText}
        disabled={shown.zoom >= maxZoom}
        on:click={() => press(() => step(1))}
      />
      <Button
        kind="ghost"
        size="small"
        icon={FitToScreen}
        iconDescription={resetText}
        disabled={!zoomedIn}
        on:click={() => press(reset)}
      />
      {#if $$slots.actions}
        <div class:bx--image-viewer__actions={true}>
          <slot name="actions" />
        </div>
      {/if}
    </div>
  {/if}
  <AspectRatio {ratio}>
    <!-- svelte-ignore a11y-no-noninteractive-tabindex a11y-no-noninteractive-element-interactions -->
    <div
      bind:this={stage}
      role="group"
      aria-label={alt || undefined}
      aria-describedby="{idPrefix}-keys"
      tabindex="0"
      class:bx--image-viewer__stage={true}
      class:bx--image-viewer__stage--zoomed={zoomedIn}
      use:imageGestures={{
        onMove: ({ dx, dy, factor, at }) => {
          if (!ready) return;
          const moved = panView(shown, dx, dy, frame);
          show(
            factor === 1
              ? moved
              : zoomView(moved, moved.zoom * factor, frame, at),
          );
        },
      }}
      on:keydown={handleKeydown}
      on:scroll={keepInPlace}
    >
      <div
        class:bx--image-viewer__picture={true}
        class:bx--image-viewer__picture--placed={ready}
        {style}
      >
        <img
          bind:this={image}
          class:bx--image-viewer__image={true}
          {src}
          {alt}
          draggable="false"
          on:load={() => {
            readRatio();
            dispatch("load");
          }}
          on:error={() => {
            // The marks and the zoom are for a picture that isn't there.
            imageRatio = 0;
            dispatch("error");
          }}
        />
        {#if ready && marks.length > 0}
          <ul aria-label={marksText}>
            {#each marks as mark (mark.id)}
              <li>
                <button
                  type="button"
                  class:bx--image-viewer__mark={true}
                  class:bx--image-viewer__mark--error={mark.kind === "error"}
                  aria-label={mark.text}
                  title={mark.text}
                  style:left="{mark.x * 100}%"
                  style:top="{mark.y * 100}%"
                  style:width="{mark.width * 100}%"
                  style:height="{mark.height * 100}%"
                  on:focus={(event) => {
                    // A press would move the mark away before the release.
                    if (event.currentTarget.matches(":focus-visible"))
                      reveal(mark);
                  }}
                  on:click={() => goTo(mark)}
                ></button>
              </li>
            {/each}
          </ul>
        {/if}
      </div>
      {#if zoomedIn && visiblePart && !hideMap}
        <div
          class:bx--image-viewer__map={true}
          style:aspect-ratio={imageRatio}
          aria-hidden="true"
        >
          <img {src} alt="" draggable="false" />
          <span
            class:bx--image-viewer__window={true}
            style:left="{visiblePart.left * 100}%"
            style:top="{visiblePart.top * 100}%"
            style:width="{visiblePart.width * 100}%"
            style:height="{visiblePart.height * 100}%"
          ></span>
        </div>
      {/if}
    </div>
  </AspectRatio>
  <span id="{idPrefix}-keys" hidden>{keysText}</span>
</div>
