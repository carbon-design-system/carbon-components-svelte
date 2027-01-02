<script>
  /**
   * @typedef {object} ShellBannerItem
   * @property {string} [id] - Tells the banner from the others. Defaults to its `dismissId`, then its `title`.
   * @property {"error" | "info" | "info-square" | "success" | "warning" | "warning-alt"} [kind] - Defaults to `"info"`.
   * @property {string} title
   * @property {string} [subtitle]
   * @property {boolean} [dismissible] - Defaults to the `dismissible` prop.
   * @property {string} [dismissId]
   * @property {string} [statusIconDescription] - Label of its status icon for screen readers. Defaults to the kind, such as "Warning".
   */

  /**
   * @template {ShellBannerItem} [Item=ShellBannerItem]
   */

  /**
   * @event close - Dispatched when the user closes a banner. Cancelable: call `preventDefault()` to keep it open.
   * @property {string | undefined} dismissId
   * @property {Item} [item] - The closed banner, with `items`.
   * @restProps {section}
   * @slot {{}} - Extra content under the subtitle.
   * @slot {{}} titleChildren
   * @slot {{}} subtitleChildren
   * @slot {{ item?: Item }} actions - An action, such as a `NotificationActionButton`. With `items`, it renders in each banner, with its `item`.
   */

  /**
   * Specify the kind of banner.
   * @type {"error" | "info" | "info-square" | "success" | "warning" | "warning-alt"}
   */
  export let kind = "info";

  /**
   * Specify the title text.
   * Alternatively, use the named slot "titleChildren".
   */
  export let title = "";

  /**
   * Specify the subtitle text.
   * Alternatively, use the named slot "subtitleChildren".
   */
  export let subtitle = "";

  /**
   * Specify more than one banner. The worst shows (error, then warning, then
   * info, then success), and a button opens the others below it. Two of the
   * same kind keep their order. Replaces `kind`, `title`, `subtitle` and
   * `dismissId`, which each item has of its own, and `thin`.
   * @type {ReadonlyArray<Item> | undefined}
   */
  export let items = undefined;

  /**
   * Specify the text of the button that shows the other banners of `items`.
   * `count` is how many there are, and `locale` is the one of
   * `setLocaleContext`.
   * @type {(count: number, expanded: boolean, locale?: string) => string}
   */
  export let moreText = (count, expanded, locale) =>
    expanded ? "Show one" : `${count.toLocaleString(locale)} more`;

  /**
   * Specify where the banner sits. `"above-header"` is fixed to the top of
   * the viewport and moves the `Header`, `SideNav` and header panels down
   * by its height through `--ccs-shell-offset`. Mount one at a time.
   * `"content"` is a strip that renders as the first child of `Content`, so
   * it follows the side nav's width and the text direction.
   * @type {"above-header" | "content"}
   */
  export let placement = "content";

  /**
   * Set to `true` to stick a `"content"` banner under the header while the
   * page scrolls. Has no effect on an `"above-header"` banner.
   */
  export let sticky = false;

  /**
   * Set to `true` for a 4px strip with the kind's icon and the title in a
   * tab hanging below it. Give it a `title`: the icon says the kind, not
   * what the strip means.
   */
  export let thin = false;

  /** Set to `false` to use the high contrast variant */
  export let lowContrast = true;

  /** Set to `true` to show a close button */
  export let dismissible = false;

  /**
   * Remember that the banner was dismissed in `localStorage`, under the key
   * `ccs-shell-banner:{dismissId}`. It stays closed on later visits and in
   * other tabs until the id changes, so give each announcement its own id.
   * The server cannot read it: a dismissed banner is in the server markup
   * and closes once the page mounts. To avoid that, set `open` to `false`
   * from a cookie on the server.
   * @type {string | undefined}
   */
  export let dismissId = undefined;

  /** Specify the ARIA label for the close button */
  export let closeButtonDescription = "Dismiss banner";

  /** Specify the name of the banner's landmark region */
  export let label = "Site announcement";

  /**
   * Set to `true` for a banner that appears while the page is open. When it
   * opens, its text goes to the shared screen reader announcer, politely.
   * The banner itself stays a plain region, and it never uses
   * `role="alert"`. A banner that is there at load should leave this
   * unset.
   */
  export let announce = false;

  /**
   * Specify the label of the status icon for screen readers.
   * Defaults to the kind, such as "Warning".
   * @type {string | undefined}
   */
  export let statusIconDescription = undefined;

  /**
   * Specify the id of the title element. A `NotificationActionButton` in
   * the banner is described by it.
   */
  export let titleId = useId("shell-banner");

  /**
   * Set to `false` to hide the banner, or to show it again.
   * @bindable writable
   */
  export let open = true;

  /**
   * Obtain a reference to the banner element.
   * @type {null | HTMLElement}
   * @bindable readonly
   */
  export let ref = null;

  import { createEventDispatcher, onMount, tick } from "svelte";
  import StorageBinding from "../LocalStorage/StorageBinding.svelte";
  import NotificationActionButton from "../Notification/NotificationActionButton.svelte";
  import { statusIconLabel } from "../Notification/status-icon-label.js";
  import { NOTIFICATION_QUEUE_COLLAPSE_MS } from "../constants/timing.js";
  import { announce as announceMessage } from "../utils/announcer.js";
  import { splitAriaNaming } from "../utils/aria-naming.js";
  import { durationToken } from "../utils/duration-token.js";
  import { returnFocus } from "../utils/focus.js";
  import { useId } from "../utils/id-scope.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { observeResize } from "../utils/shared-observer.js";
  import { sticky as stickyAction } from "../utils/sticky.js";
  import { addPooledListener } from "../utils/window-listener-pool.js";
  import ShellBannerBody from "./ShellBannerBody.svelte";
  import { getNavStores } from "./nav-store.js";
  import { orderBanners } from "./shell-banner-items.js";

  const localeContext = getLocaleContext();
  const { shellOffset, contained } = getNavStores();
  const dispatch = createEventDispatcher();
  const owner = useId("shell-banner-owner");

  // A single-line banner is 2.5rem (a thin one 0.25rem), so the server
  // markup reserves that much before the page measures the real height.
  const estimate = { fat: "2.5rem", thin: "0.25rem" };

  let mounted = false;
  let dismissed = false;
  /** @type {null | HTMLElement} */
  let prevFocus = null;
  /** @type {() => void} */
  let stopOffset = () => {};
  // Closed by a mouse or pen over the banner: the empty banner keeps its
  // space until the pointer leaves it or the page scrolls, so the shell
  // does not move under the pointer.
  let held = false;
  let pointerType = "";
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let releaseTimer;
  /** @type {() => void} */
  let stopScrollRelease = () => {};

  $: aboveHeader = placement === "above-header";
  $: titled = Boolean(title || $$slots.titleChildren);
  $: ({ ariaLabel, ariaLabelledBy, ariaDescribedBy, rest } =
    splitAriaNaming($$restProps));
  $: if (dismissed) open = false;

  let expanded = false;
  /** Rows closed without a `dismissId`, until they leave `items`. */
  let closedKeys = /** @type {Set<string>} */ (new Set());
  /** @type {Record<string, unknown>} */
  let dismissedIds = {};
  /** What a held banner keeps its space with. */
  let heldRows = /** @type {Array<{ key: string, item: Item }>} */ ([]);

  $: listed = items != null;
  $: rows = orderBanners(items ?? []);
  $: syncRows(rows);
  $: openRows = rows.filter(
    ({ key, item }) =>
      !closedKeys.has(key) &&
      !(item.dismissId !== undefined && dismissedIds[item.dismissId]),
  );
  $: if (openRows.length < 2) expanded = false;
  $: shownRows = held ? heldRows : expanded ? openRows : openRows.slice(0, 1);
  $: visible = open && (!listed || openRows.length > 0);

  $: syncOffset(mounted && (visible || held) && aboveHeader ? ref : null);
  $: if (visible && held) release();
  $: syncAnnounce(mounted && visible && !listed);
  $: syncAnnounceRows(mounted && visible && listed ? openRows : []);

  /** @param {Array<{ key: string, item: Item }>} rows */
  function syncRows(rows) {
    const unseen = rows.flatMap(({ item: { dismissId } }) =>
      dismissId !== undefined && !(dismissId in dismissedIds)
        ? [[dismissId, false]]
        : [],
    );
    if (unseen.length > 0) {
      dismissedIds = { ...dismissedIds, ...Object.fromEntries(unseen) };
    }
    if (closedKeys.size === 0) return;
    const keys = new Set(rows.map(({ key }) => key));
    closedKeys = new Set([...closedKeys].filter((key) => keys.has(key)));
  }

  // Said once for each time the banner opens, and never for one that is
  // there at load unless `announce` is set.
  let announced = false;

  /** @param {boolean} isOpen */
  function syncAnnounce(isOpen) {
    if (!isOpen) {
      announced = false;
    } else if (!announced) {
      announced = true;
      if (announce) tick().then(say);
    }
  }

  function say() {
    const text = ref?.querySelector(".bx--shell-banner__text")?.textContent;
    if (!ref || !text?.trim()) return;
    const kindLabel = statusIconDescription || statusIconLabel(kind);
    announceMessage(`${kindLabel}: ${text.replace(/\s+/g, " ").trim()}`, {
      channel: "shell-banner",
      source: ref,
    });
  }

  /** @type {Set<string>} */
  let announcedKeys = new Set();

  /** @param {Array<{ key: string, item: Item }>} rows */
  function syncAnnounceRows(rows) {
    const fresh = rows.filter(({ key }) => !announcedKeys.has(key));
    announcedKeys = new Set(rows.map(({ key }) => key));
    if (!announce || fresh.length === 0) return;
    const text = fresh
      .map(({ item }) => {
        const kindLabel =
          item.statusIconDescription || statusIconLabel(item.kind ?? "info");
        return `${kindLabel}: ${[item.title, item.subtitle].filter(Boolean).join(" ")}`;
      })
      .join(" ");
    tick().then(() => {
      if (ref) announceMessage(text, { channel: "shell-banner", source: ref });
    });
  }

  /**
   * Publish the banner's height as `--ccs-shell-offset` on `<html>`, or on
   * its `UIShellContainer`, which the fixed shell parts read. Only the banner that set the property
   * clears it.
   * @param {null | HTMLElement} node
   */
  function syncOffset(node) {
    stopOffset();
    if (!node) {
      stopOffset = () => {};
      return;
    }
    /** @type {HTMLElement} */
    const root =
      (contained && node.closest(".bx--ui-shell-container")) ||
      document.documentElement;
    /** @param {number} height */
    const publish = (height) => {
      root.style.setProperty("--ccs-shell-offset", `${height}px`);
      shellOffset.set(height);
      root.dataset.ccsShellBanner = owner;
    };
    publish(node.getBoundingClientRect().height);
    const stop = observeResize(node, () =>
      publish(node.getBoundingClientRect().height),
    );
    stopOffset = () => {
      stop();
      if (root.dataset.ccsShellBanner !== owner) return;
      root.style.removeProperty("--ccs-shell-offset");
      shellOffset.set(0);
      root.removeAttribute("data-ccs-shell-banner");
    };
  }

  /** @param {FocusEvent} event */
  function handleFocusIn(event) {
    if (movingFocus) return;
    const from = event.relatedTarget;
    if (!(from instanceof Node && ref?.contains(from))) {
      prevFocus = from instanceof HTMLElement ? from : null;
    }
  }

  function release() {
    clearTimeout(releaseTimer);
    stopScrollRelease();
    stopScrollRelease = () => {};
    held = false;
  }

  function handlePointerLeave() {
    if (!held) return;
    clearTimeout(releaseTimer);
    releaseTimer = setTimeout(
      release,
      durationToken(ref, "moderate-01", NOTIFICATION_QUEUE_COLLAPSE_MS),
    );
  }

  // Touch has no hover, and a keyboard close has no pointer to protect.
  function holdSpace() {
    if (pointerType && pointerType !== "touch" && ref?.matches(":hover")) {
      heldRows = shownRows;
      held = true;
      stopScrollRelease = addPooledListener("scroll", release, {
        capture: true,
        passive: true,
      });
    }
  }

  function close() {
    if (!dispatch("close", { dismissId }, { cancelable: true })) return;
    const hadFocus = !!ref?.contains(document.activeElement);
    holdSpace();
    // See `close` in dialog-lifecycle.js: a second write would keep it closed.
    if (open) open = false;
    if (dismissId) dismissed = true;
    leave(hadFocus);
  }

  // The banner unmounts with its close button focused. Send focus back
  // to where it came from, else to `Content`, which takes focus when it
  // has a `tabindex`, as a skip link's target does.
  /** @param {boolean} hadFocus */
  function leave(hadFocus) {
    const target = prevFocus;
    prevFocus = null;
    if (!hadFocus) return;
    tick().then(() => {
      returnFocus(
        target?.isConnected
          ? target
          : document.querySelector("main.bx--content[tabindex]"),
      );
    });
  }

  // Focus that goes from a closed row to the next one still came from where
  // `prevFocus` says.
  let movingFocus = false;

  /**
   * @param {{ key: string, item: Item }} row
   * @param {number} index
   * @param {MouseEvent} event
   */
  function closeRow({ key, item }, index, event) {
    // The next banner is under the pointer now, so the second press of a
    // double click would close that one too.
    if (event.detail > 1) return;
    const detail = { dismissId: item.dismissId, item };
    if (!dispatch("close", detail, { cancelable: true })) return;
    const hadFocus = !!ref?.contains(document.activeElement);
    const last = openRows.length === 1;
    if (last) holdSpace();
    if (item.dismissId === undefined) {
      closedKeys = new Set(closedKeys).add(key);
    } else {
      dismissedIds = { ...dismissedIds, [item.dismissId]: true };
    }
    if (last) {
      leave(hadFocus);
      return;
    }
    if (!hadFocus) return;
    tick().then(() => {
      const nodes = ref?.querySelectorAll(".bx--shell-banner__item") ?? [];
      const next = nodes[Math.min(index, nodes.length - 1)];
      const button =
        next?.querySelector(".bx--inline-notification__close-button") ??
        next?.querySelector("button, a[href]");
      movingFocus = true;
      if (button instanceof HTMLElement) returnFocus(button);
      movingFocus = false;
    });
  }

  /**
   * @param {{ key: string, item: Item }} row
   * @param {number} index
   * @returns {(event: MouseEvent) => void}
   */
  function closeHandler(row, index) {
    return (event) => closeRow(row, index, event);
  }

  /** @param {string | undefined} kind */
  function accent(kind) {
    if (kind === "warning-alt") return "warning";
    if (kind === undefined || kind === "info-square") return "info";
    return kind;
  }

  onMount(() => {
    mounted = true;
    return () => {
      stopOffset();
      clearTimeout(releaseTimer);
      stopScrollRelease();
    };
  });
</script>

{#if dismissId && !listed}
  <StorageBinding
    storageType="localStorage"
    key="ccs-shell-banner:{dismissId}"
    bind:value={dismissed}
  />
{/if}

{#each Object.keys(dismissedIds) as id (id)}
  <StorageBinding
    storageType="localStorage"
    key="ccs-shell-banner:{id}"
    bind:value={dismissedIds[id]}
  />
{/each}

<svelte:head>
  {#if visible && aboveHeader}
    <!-- {@html} exemption: the only `{@html}` in this component. It writes a
    `<style>` that holds the offset's estimate for the server markup, before
    the page can measure the banner and set `--ccs-shell-offset` on `<html>`.
    The value is one of two constants (`estimate`), never consumer input, so
    nothing here is sanitized or needs to be. -->
    {@html `<style>:root{--ccs-shell-offset:${thin && !listed ? estimate.thin : estimate.fat}}</style>`}
  {/if}
</svelte:head>

{#if visible || held}
  <section
    bind:this={ref}
    use:stickyAction={{ enabled: sticky && !aboveHeader }}
    aria-hidden={held ? "true" : undefined}
    aria-label={ariaLabel ?? label}
    aria-labelledby={ariaLabelledBy}
    aria-describedby={ariaDescribedBy}
    class:bx--shell-banner={true}
    class:bx--shell-banner--above-header={aboveHeader}
    class:bx--shell-banner--content={!aboveHeader}
    class:bx--shell-banner--sticky={sticky && !aboveHeader}
    class:bx--shell-banner--list={listed}
    class:bx--shell-banner--thin={thin && !listed}
    class:bx--shell-banner--held={held}
    class:bx--shell-banner--low-contrast={lowContrast && !held}
    class:bx--shell-banner--high-contrast={!lowContrast && !held}
    class:bx--shell-banner--error={!listed && kind === "error"}
    class:bx--shell-banner--info={!listed &&
      (kind === "info" || kind === "info-square")}
    class:bx--shell-banner--success={!listed && kind === "success"}
    class:bx--shell-banner--warning={!listed &&
      (kind === "warning" || kind === "warning-alt")}
    {...rest}
    on:click
    on:focusin={handleFocusIn}
    on:pointerdown={(event) => {
      pointerType = event.pointerType;
    }}
    on:pointerenter={() => clearTimeout(releaseTimer)}
    on:pointerleave={handlePointerLeave}
  >
    {#if listed}
      {#each shownRows as row, index (row.key)}
        {@const item = row.item}
        <div
          class:bx--shell-banner__item={true}
          class:bx--shell-banner--low-contrast={lowContrast && !held}
          class:bx--shell-banner--high-contrast={!lowContrast && !held}
          class:bx--shell-banner--error={accent(item.kind) === "error"}
          class:bx--shell-banner--info={accent(item.kind) === "info"}
          class:bx--shell-banner--success={accent(item.kind) === "success"}
          class:bx--shell-banner--warning={accent(item.kind) === "warning"}
        >
          <ShellBannerBody
            kind={item.kind ?? "info"}
            title={item.title}
            subtitle={item.subtitle}
            titled={!!item.title}
            subtitled={!!item.subtitle}
            titleId="{titleId}-{index}"
            {lowContrast}
            {aboveHeader}
            statusIconDescription={item.statusIconDescription}
            dismissible={item.dismissible ?? dismissible}
            {closeButtonDescription}
            describeClose
            onClose={closeHandler(row, index)}
          >
            <svelte:fragment slot="actions">
              {#if index === 0 && openRows.length > 1}
                <NotificationActionButton
                  aria-expanded={expanded}
                  on:click={() => (expanded = !expanded)}
                >
                  {moreText(
                    openRows.length - 1,
                    expanded,
                    $localeContext.locale,
                  )}
                </NotificationActionButton>
              {/if}
              <slot name="actions" {item} />
            </svelte:fragment>
          </ShellBannerBody>
        </div>
      {/each}
    {:else}
      <ShellBannerBody
        {kind}
        {title}
        {subtitle}
        {titled}
        subtitled={Boolean(subtitle || $$slots.subtitleChildren)}
        {titleId}
        {thin}
        {lowContrast}
        {aboveHeader}
        {statusIconDescription}
        {dismissible}
        {closeButtonDescription}
        onClose={close}
      >
        <svelte:fragment slot="title">
          <slot name="titleChildren">{title}</slot>
        </svelte:fragment>
        <svelte:fragment slot="subtitle">
          <slot name="subtitleChildren">{subtitle}</slot>
        </svelte:fragment>
        <slot />
        <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment
        >
      </ShellBannerBody>
    {/if}
  </section>
{/if}
