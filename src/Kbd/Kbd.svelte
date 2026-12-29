<script>
  /**
   * @typedef {"ctrl" | "control" | "alt" | "option" | "shift" | "meta" | "command" | "enter" | "return" | "escape" | "escapeName" | "tab" | "backspace" | "delete" | "forwardDelete" | "del" | "forwardDel" | "space" | "arrowUp" | "arrowDown" | "arrowLeft" | "arrowRight" | "pageUp" | "pageDown" | "home" | "end"} KbdTranslationId
   * @restProps {kbd}
   * @slot {{}}
   */

  /**
   * Specify the shortcut to show, such as `"mod+k"` or `"shift+?"`. `mod`
   * shows Command on Apple platforms and Ctrl elsewhere. A modifier can
   * stand on its own, such as `"alt"`. Leave it empty to show the
   * default slot as one key.
   */
  export let shortcut = "";

  /**
   * Specify the size of the keys.
   * @type {"sm" | "default"}
   */
  export let size = "default";

  /**
   * Specify how the keys look: `"keycap"` boxes each key; `"muted"` runs
   * them together as secondary text, as menus show shortcuts: icons run
   * together on Apple platforms, Ctrl+Shift+P elsewhere; `"soft"` puts them
   * on one tinted background, at a height of 20px, whatever the `size`.
   * @type {"keycap" | "muted" | "soft"}
   */
  export let variant = "keycap";

  /**
   * Set to `true` to show the keys as on an Apple platform, or `false` as
   * elsewhere. Unset, it follows the browser once mounted; the server renders
   * the keys for other platforms.
   * @type {boolean | undefined}
   */
  export let apple = undefined;

  /** Default translation ids */
  export const translationIds = /** @type {const} */ ({
    ctrl: "ctrl",
    control: "control",
    alt: "alt",
    option: "option",
    shift: "shift",
    meta: "meta",
    command: "command",
    enter: "enter",
    return: "return",
    escape: "escape",
    escapeName: "escapeName",
    tab: "tab",
    backspace: "backspace",
    delete: "delete",
    forwardDelete: "forwardDelete",
    del: "del",
    forwardDel: "forwardDel",
    space: "space",
    arrowUp: "arrowUp",
    arrowDown: "arrowDown",
    arrowLeft: "arrowLeft",
    arrowRight: "arrowRight",
    pageUp: "pageUp",
    pageDown: "pageDown",
    home: "home",
    end: "end",
  });

  /**
   * Override the default translations of the key names. Words such as
   * "Ctrl" are shown on the keys; names such as "Command" are read by
   * screen readers for the icons shown on Apple platforms. A key it
   * returns `undefined` for uses the nearest `setKbdTranslations`, then
   * `setTranslateContext`, then English.
   * @type {(id: KbdTranslationId) => string | undefined}
   */
  export let translateWithId = function translateWithId(id) {
    return shared?.(id) ?? contextTranslate?.(id) ?? KBD_TRANSLATIONS[id];
  };

  /**
   * Obtain a reference to the outer `kbd` element.
   * @bindable readonly
   * @type {null | HTMLElement}
   */
  export let ref = null;

  import { applePlatform } from "../utils/keyboard-shortcut.js";
  import { getTranslateContext } from "../utils/translate-context.js";
  import { KBD_GLYPHS } from "./kbd-glyphs.js";
  import { KBD_TRANSLATIONS, kbdKeys } from "./kbd-keys.js";
  import { getKbdTranslations } from "./kbd-translations.js";

  const shared = getKbdTranslations();
  const contextTranslate = getTranslateContext();

  $: isApple = apple ?? $applePlatform;
  /** @type {(id: KbdTranslationId) => string} */
  let translate;
  $: translate = (id) =>
    translateWithId(id) ??
    shared?.(id) ??
    contextTranslate?.(id) ??
    KBD_TRANSLATIONS[id];

  /**
   * @param {string} value
   * @param {boolean} onApple
   * @param {(id: KbdTranslationId) => string} translate
   */
  function describe(value, onApple, translate) {
    const keys = kbdKeys(value, onApple, translate);
    return { keys, names: keys.map((key) => key.name).join(" ") };
  }

  // Unless `apple` is set, both platforms' keys render in one place and CSS
  // shows one: the page's (`<html data-ccs-platform>`, from `platformScript`)
  // or, without it, the other platforms' until mount. The place is as wide
  // as the wider set, so the swap never moves the layout.
  $: platforms =
    apple === undefined
      ? [
          { id: "other", ...describe(shortcut, false, translate) },
          { id: "apple", ...describe(shortcut, true, translate) },
        ]
      : [
          {
            id: apple ? "apple" : "other",
            ...describe(shortcut, apple, translate),
          },
        ];
  $: hasKeys = platforms[0].keys.length > 0;
</script>

<kbd
  bind:this={ref}
  class:bx--kbd={true}
  class:bx--kbd--sm={size === "sm"}
  class:bx--kbd--muted={variant === "muted"}
  class:bx--kbd--soft={variant === "soft"}
  class:bx--kbd--apple={isApple}
  class:bx--kbd--both={apple === undefined}
  {...$$restProps}
>
  {#if hasKeys}
    {#each platforms as platform (platform.id)}
      <!-- eslint-disable svelte/no-index-key -- key legends are per-platform constants -->
      <span
        class:bx--kbd__platform={true}
        class:bx--kbd__platform--apple={platform.id === "apple"}
        class:bx--kbd__platform--other={platform.id === "other"}
        ><span class:bx--visually-hidden={true}>{platform.names}</span
        >{#each platform.keys as key, index (index)}<kbd
            class:bx--kbd__key={true}
            aria-hidden="true"
            >{#if key.icon}<svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 32 32"
                fill="currentColor"
                preserveAspectRatio="xMidYMid meet"
                width="16"
                height="16"
                aria-hidden="true"
                class="bx--kbd__icon"
                data-icon={key.icon}
                >{#each KBD_GLYPHS[key.icon] as d (d)}<path {d} />{/each}</svg
              >{:else}{key.label}{/if}</kbd
          >{/each}</span
      >
      <!-- eslint-enable svelte/no-index-key -->
    {/each}
  {:else}
    <kbd class:bx--kbd__key={true}><slot /></kbd>
  {/if}
</kbd>
