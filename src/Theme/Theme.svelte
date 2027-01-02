<script context="module">
  /** @typedef {"white" | "g10" | "g80" | "g90" | "g100"} CarbonTheme */

  import { themeLabels } from "./theme-labels.js";

  /** @type {Record<CarbonTheme, string>} */
  export const themes = themeLabels;
</script>

<script>
  /**
   * Dynamic, client-side theming using CSS variables.
   * Only works with `carbon-components-svelte/css/all.css`.
   */

  /**
   * @typedef {import("./carbon-tokens").CarbonToken} CarbonToken
   * @event update
   * @type {object}
   * @property {CarbonTheme} theme
   * @slot {{ theme: CarbonTheme; }}
   */

  /**
   * Set the current Carbon theme.
   * @type {CarbonTheme}
   * @bindable writable
   */
  export let theme = "white";

  /**
   * Customize a theme with your own tokens. Keys are Carbon v11 token names
   * (`"button-primary"`, `"layer-01"`), set as `--cds-{token}`, or custom
   * properties with their whole name (`"--ccs-radius-control"`).
   * @see https://carbondesignsystem.com/elements/themes/overview/#customizing-a-theme
   * @type {Partial<Record<CarbonToken | `--ccs-${string}`, string>>}
   */
  export let tokens = {};

  /** Set to `true` to persist the theme using window.localStorage */
  export let persist = false;

  /** Specify the local storage key */
  export let persistKey = "theme";

  /**
   * Set to `true` to follow the operating system color scheme.
   * `theme` is set from `systemThemes` on mount and on every change;
   * set `theme` yourself to override until the next system change.
   *
   * Set to `"fallback"` to follow the system only until the theme is set
   * another way. With `persist`, a stored theme wins over the system, and
   * only themes not set from the system are stored.
   * @type {boolean | "fallback"}
   */
  export let system = false;

  /**
   * Specify the themes to apply for the light and dark system color schemes.
   * @type {[light: CarbonTheme, dark: CarbonTheme]}
   */
  export let systemThemes = ["white", "g100"];

  import { createEventDispatcher, onMount, tick } from "svelte";
  import LocalStorage from "../LocalStorage/LocalStorage.svelte";
  import { parseStoredValue, safeBrowserStorage } from "../utils/storage.js";
  import { addPooledListener } from "../utils/window-listener-pool.js";
  import { customProperty, withContextualTokens } from "./contextual-tokens.js";

  const dispatch = createEventDispatcher();

  let prevTheme = theme;
  let mounted = false;

  // Captured before LocalStorage restores a stored value.
  const initialTheme = theme;

  /** @type {MediaQueryList | undefined} */
  let mql;

  // With `system="fallback"`: whether the theme still comes from the system,
  // and the last theme the system set, to tell a pick apart from it.
  let following = true;
  /** @type {CarbonTheme | undefined} */
  let systemTheme;

  // With `system="fallback"`, `LocalStorage` is not used: it stores the theme
  // on mount, which would record the system theme as a pick.
  const storage = safeBrowserStorage("localStorage");
  /** @type {string | null} */
  let storedItem = null;
  let storedKey = persistKey;

  // Tokens set on the document, so one dropped from `tokens` can be removed.
  /** @type {Set<string>} */
  const appliedTokens = new Set();

  /** @param {CarbonTheme} theme */
  const isLight = (theme) => theme === "white" || theme === "g10";

  /**
   * @param {CarbonTheme} theme
   * @param {Record<string, string>} values
   */
  function applyStyles(theme, values) {
    const { style } = document.documentElement;
    for (const [token, value] of Object.entries(values)) {
      style.setProperty(customProperty(token), value);
      appliedTokens.add(token);
    }
    if (theme in themes) {
      style.setProperty("color-scheme", isLight(theme) ? "light" : "dark");
    }
  }

  /**
   * A dark theme prints in White's colors, and colors made for a dark page
   * don't go with them. Sizes, corners and fonts stay.
   */
  function clearDarkColors() {
    if (isLight(theme)) return;
    const { style } = document.documentElement;
    style.removeProperty("color-scheme");
    for (const token of appliedTokens) {
      const value = appliedValues[token];
      if (
        CSS.supports("color", value) ||
        (value !== "none" && CSS.supports("background-image", value))
      ) {
        style.removeProperty(customProperty(token));
      }
    }
  }

  /** @param {{ matches: boolean }} event */
  function onSystemChange(event) {
    theme = event.matches ? systemThemes[1] : systemThemes[0];
    systemTheme = theme;
  }

  function watchSystem() {
    // Without matchMedia, the current theme stands in for the system theme.
    systemTheme = theme;
    if (typeof window === "undefined" || !window.matchMedia) return;
    if (!mql) {
      mql = window.matchMedia("(prefers-color-scheme: dark)");
      mql.addEventListener("change", onSystemChange);
    }
    onSystemChange(mql);
  }

  /**
   * Apply a stored item; a missing or invalid one hands the theme back to the system.
   * @param {string | null} item
   */
  function restorePick(item) {
    storedItem = item;
    const value = item == null ? undefined : parseStoredValue(item);
    if (typeof value === "string" && value in themes) {
      theme = /** @type {CarbonTheme} */ (value);
      following = false;
    } else {
      following = true;
    }
  }

  /** @param {StorageEvent} event */
  function onStorage(event) {
    if (event.storageArea && event.storageArea !== window.localStorage) return;
    if (event.key !== null && event.key !== persistKey) return;
    restorePick(event.newValue);
    if (following) watchSystem();
  }

  function unwatchSystem() {
    mql?.removeEventListener("change", onSystemChange);
    mql = undefined;
    systemTheme = undefined;
  }

  function fallbackTheme() {
    if (mql) return mql.matches ? systemThemes[1] : systemThemes[0];
    return initialTheme;
  }

  function finishMount() {
    if (system === "fallback" && persist)
      restorePick(storage.getItem(persistKey));
    // Resolve the system theme before snapshotting so mount does not dispatch `update`.
    if (system === true || (system === "fallback" && following)) watchSystem();
    // A restored theme that is not valid is replaced in the next flush.
    prevTheme = persist && !(theme in themes) ? fallbackTheme() : theme;
    mounted = true;
  }

  onMount(() => {
    let destroyed = false;
    const stopPrint = [
      addPooledListener("beforeprint", clearDarkColors),
      addPooledListener("afterprint", () => applyStyles(theme, appliedValues)),
    ];

    // With `system` and `persist`, wait for the mount flush to end so the
    // stored value is restored first. On Svelte 3/4 a second write to the
    // bound value in the same flush never reaches LocalStorage.
    if (system === true && persist) {
      tick().then(() => {
        if (!destroyed) finishMount();
      });
    } else {
      finishMount();
    }

    return () => {
      destroyed = true;
      for (const stop of stopPrint) stop();
      unwatchSystem();
      window.removeEventListener("storage", onStorage);
    };
  });

  $: fallbackPersist = mounted && system === "fallback" && persist;

  $: if (mounted) {
    window.removeEventListener("storage", onStorage);
    if (fallbackPersist) window.addEventListener("storage", onStorage);
  }

  $: if (fallbackPersist && persistKey !== storedKey) {
    storedKey = persistKey;
    restorePick(storage.getItem(persistKey));
  }

  // A theme set while following, other than by the system, is a pick.
  $: if (
    mounted &&
    system === "fallback" &&
    following &&
    systemTheme !== undefined &&
    theme !== systemTheme
  ) {
    following = false;
  }

  // Runs before the apply block so the resolved theme is applied in the same flush.
  $: if (mounted) {
    if (system === true || (system === "fallback" && following)) {
      systemThemes;
      watchSystem();
    } else {
      unwatchSystem();
    }
  }

  $: if (
    fallbackPersist &&
    !following &&
    theme in themes &&
    theme !== storedItem
  ) {
    storage.setItem(persistKey, theme);
    storedItem = theme;
  }

  // LocalStorage sets `undefined` when the key is removed or storage is
  // cleared, and a stored value can be any string.
  $: if (persist && !(theme in themes)) theme = fallbackTheme();

  $: appliedValues = withContextualTokens(tokens);

  // Apply theme before dispatching update. Reactive blocks run in source order,
  // and a throwing on:update handler aborts the rest of the flush.
  $: if (typeof window !== "undefined") {
    // Components that fade a color on hover would also fade it to the new
    // theme. Note the transitions running now, so only the ones the swap
    // starts are canceled below.
    const running = document.getAnimations
      ? new Set(document.getAnimations())
      : undefined;

    for (const token of appliedTokens) {
      if (token in appliedValues) continue;
      document.documentElement.style.removeProperty(customProperty(token));
      appliedTokens.delete(token);
    }

    applyStyles(theme, appliedValues);

    if (theme in themes) {
      document.documentElement.setAttribute("theme", theme);
    } else {
      console.warn(
        `[Theme.svelte] invalid theme "${theme}". Value must be one of: ${JSON.stringify(
          Object.keys(themes),
        )}${
          // all.css has a CSS-only "system" theme for <html>, but `theme`
          // holds the concrete theme that controls show and `persist` stores.
          /** @type {string} */ (theme) === "system"
            ? '. Set the "system" prop to follow the system color scheme.'
            : ""
        }`,
      );
    }

    if (running) {
      // `getAnimations` applies the new styles, which starts the transitions.
      for (const animation of document.getAnimations()) {
        if (animation instanceof CSSTransition && !running.has(animation)) {
          animation.cancel();
        }
      }
    }
  }

  $: if (mounted && theme !== prevTheme) {
    prevTheme = theme;
    dispatch("update", { theme });
  }
</script>

{#if persist && system !== "fallback"}
  <LocalStorage bind:value={theme} key={persistKey} />
{/if}

<slot {theme} />
