<script>
  /**
   * The bar that finds and replaces in a `CodeEditor`. Put it above the
   * editor, which it opens for with Ctrl+F, or Command+F on a Mac.
   *
   * @restProps {div}
   */

  /**
   * Specify the field to search, the `ref` of a `CodeEditor`.
   * @type {null | HTMLTextAreaElement}
   */
  export let field = null;

  /**
   * Set to `true` to open the bar, such as from a button. Ctrl+F or Command+F
   * in the editor opens it too.
   * @bindable writable
   */
  export let open = false;

  /**
   * Specify the text to find. Opening the bar with a part of a line selected
   * sets it.
   * @bindable writable
   */
  export let searchText = "";

  /**
   * Specify the text to replace it with. An empty one deletes the matches.
   * @bindable writable
   */
  export let replaceText = "";

  /**
   * Set to `true` to tell uppercase from lowercase letters.
   * @bindable writable
   */
  export let matchCase = false;

  /**
   * Set to `false` to only find. An editor that is `readonly` never shows the
   * fields to replace.
   */
  export let replace = true;

  /**
   * Specify the height of the bar, as the `size` of the `ActionBar` above it.
   * @type {"xs" | "sm" | "md" | "lg"}
   */
  export let size = "md";

  /** Specify the name of the field with the text to find */
  export let findLabelText = "Find";

  /** Specify the name of the field with the text to replace it with */
  export let replaceLabelText = "Replace with";

  /** Specify the text of the button that replaces the current match */
  export let replaceButtonText = "Replace";

  /** Specify the text of the button that replaces every match */
  export let replaceAllButtonText = "Replace all";

  /** Specify the name of the button that tells uppercase from lowercase */
  export let matchCaseText = "Match case";

  /** Specify the name of the button that closes the bar */
  export let closeText = "Close";

  /** Specify the name of the button to the match before */
  export let previousText = "Previous match";

  /** Specify the name of the button to the match after */
  export let nextText = "Next match";

  /** @type {(position: number, count: number, locale?: string) => string} */
  const defaultMatchesText = (position, count, locale) =>
    count === 0
      ? "No matches"
      : `${position.toLocaleString(locale)} of ${count.toLocaleString(locale)}`;

  /**
   * Specify the text of the count, which screen readers say when it changes.
   * `locale` is the one of `setLocaleContext`.
   * @type {(position: number, count: number, locale?: string) => string}
   */
  export let matchesText = defaultMatchesText;

  /** @type {(count: number, locale?: string) => string} */
  const defaultReplacedText = (count, locale) =>
    `${count.toLocaleString(locale)} replaced`;

  /**
   * Specify what stands in place of the count after every match is replaced.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let replacedText = defaultReplacedText;

  /** Specify the id of the root element */
  export let id = useId("code-find");

  import { onMount, tick } from "svelte";
  import { get, readable, writable } from "svelte/store";
  import ActionBar from "../ActionBar/ActionBar.svelte";
  import ActionBarButton from "../ActionBar/ActionBarButton.svelte";
  import ActionBarItem from "../ActionBar/ActionBarItem.svelte";
  import { provideNoActionBar } from "../ActionBar/action-bar-alone.js";
  import { codeSearchOf } from "../CodeEditor/code-search.js";
  import SearchMatches from "../SearchMatches/SearchMatches.svelte";
  import TextInput from "../TextInput/TextInput.svelte";
  import BuiltinClose from "../icons/Close.svelte";
  import BuiltinTextFont from "../icons/TextFont.svelte";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { matchesShortcut } from "../utils/keyboard-shortcut.js";
  import { getLocaleContext } from "../utils/locale-context.js";

  const localeContext = getLocaleContext();
  const FIND = "mod+f";
  const UNDO = "mod+z";
  const REDO = ["mod+shift+z", "mod+y"];
  const FIELD_WIDTH = "6rem";

  const { Close = BuiltinClose, TextFont = BuiltinTextFont } = getIconContext();

  /** @type {import("svelte/store").Writable<"xs" | "sm" | "md" | "lg">} */
  const closeSize = writable(size);
  $: closeSize.set(size);
  provideNoActionBar(closeSize);

  /** @type {null | HTMLDivElement} */
  let ref = null;
  /** @type {null | HTMLInputElement} */
  let findField = null;
  /** @type {import("svelte/store").Readable<null | import("../CodeEditor/code-search.js").CodeSearch>} */
  let search = readable(null);
  /**
   * What the last "Replace all" did, until the search or the code changes.
   * @type {undefined | { count: number, code: string }}
   */
  let replaced;
  let wasOpen = open;

  $: attach(field);
  $: isReady = $search !== null;
  // Before the search goes, with the match to leave at.
  $: follow(open);
  $: if (isReady) find(open ? searchText : "", matchCase);
  $: count = searchText === "" ? undefined : ($search?.count ?? 0);
  $: hasNone = !count;
  $: hasReplace = replace && $search?.canReplace !== false;
  $: if ($search?.code !== replaced?.code) replaced = undefined;
  $: countText = replaced
    ? toReplacedText(replaced.count, $localeContext.locale)
    : matchesText;

  /**
   * @param {number} count
   * @param {string | undefined} locale
   */
  function toReplacedText(count, locale) {
    return () => replacedText(count, locale);
  }

  /**
   * @param {string} text
   * @param {boolean} isCaseMatched
   */
  function find(text, isCaseMatched) {
    replaced = undefined;
    get(search)?.find(text, isCaseMatched);
  }

  /** @param {boolean} open */
  function follow(open) {
    if (open === wasOpen) return;
    wasOpen = open;
    if (open) start();
    // The page closed it, so its focus would be lost.
    else if (ref?.contains(document.activeElement)) get(search)?.select();
  }

  async function start() {
    const selected = get(search)?.selected();
    if (selected) searchText = selected;
    await tick();
    findField?.focus();
    findField?.select();
  }

  function close() {
    get(search)?.select();
    open = false;
  }

  /** @param {"next" | "previous"} direction */
  function step(direction) {
    replaced = undefined;
    get(search)?.[direction]();
  }

  function replaceOne() {
    replaced = undefined;
    get(search)?.replace(replaceText);
  }

  function replaceAll() {
    const count = get(search)?.replaceAll(replaceText);
    if (count && field) replaced = { count, code: field.value };
  }

  /** @param {KeyboardEvent} event */
  function handleReplaceKeydown(event) {
    if (event.key !== "Enter" || isImeComposition(event)) return;
    if (event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    event.preventDefault();
    replaceOne();
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    if (event.defaultPrevented || isImeComposition(event)) return;
    if (matchesShortcut(event, FIND)) {
      event.preventDefault();
      findField?.focus();
      findField?.select();
    } else if (event.key === "Escape") {
      // Of the "More" menu.
      if (ref?.querySelector("[aria-expanded='true']")) return;
      // A modal or a dialog around the editor closes with the next one.
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (event.target instanceof HTMLInputElement) {
      // Its own undo.
    } else if (matchesShortcut(event, UNDO)) {
      event.preventDefault();
      get(search)?.undo();
    } else if (matchesShortcut(event, REDO)) {
      event.preventDefault();
      get(search)?.redo();
    }
  }

  /** @param {KeyboardEvent} event */
  function handleFieldKeydown(event) {
    if (event.defaultPrevented || !matchesShortcut(event, FIND)) return;
    event.preventDefault();
    if (open) start();
    else open = true;
  }

  /** @type {null | HTMLTextAreaElement} */
  let attached = null;

  /** @param {null | HTMLTextAreaElement} next */
  function attach(next) {
    if (next === attached) return;
    if (attached) {
      attached.removeEventListener("keydown", handleFieldKeydown);
      get(search)?.find("", matchCase);
    }
    attached = next;
    search = next ? codeSearchOf(next) : readable(null);
    next?.addEventListener("keydown", handleFieldKeydown);
  }

  onMount(() => () => attach(null));
</script>

{#if open}
  <div
    bind:this={ref}
    role="search"
    {id}
    {...$$restProps}
    class:bx--code-find={true}
    on:keydown={handleKeydown}
  >
    <div
      class:bx--code-find__bars={true}
      class:bx--code-find__bars--replace={hasReplace}
    >
      <ActionBar flush {size} id="{id}-find-bar" labelText={findLabelText}>
        <ActionBarItem grow minWidth={FIELD_WIDTH} id="{id}-find-item">
          <TextInput
            bind:ref={findField}
            bind:value={searchText}
            id="{id}-find"
            hideLabel
            labelText={findLabelText}
            placeholder={findLabelText}
            autocapitalize="off"
            autocomplete="off"
            autocorrect="off"
            spellcheck="false"
          />
        </ActionBarItem>
        <SearchMatches
          id="{id}-matches"
          field={findField}
          {count}
          position={$search?.position ?? 0}
          matchesText={countText}
          {previousText}
          {nextText}
          on:previous={() => step("previous")}
          on:next={() => step("next")}
        />
        <ActionBarButton
          id="{id}-case"
          icon={TextFont}
          labelText={matchCaseText}
          pressed={matchCase}
          on:click={() => (matchCase = !matchCase)}
        />
      </ActionBar>
      {#if hasReplace}
        <ActionBar
          flush
          {size}
          id="{id}-replace-bar"
          labelText={replaceButtonText}
        >
          <ActionBarItem grow minWidth={FIELD_WIDTH} id="{id}-replace-item">
            <TextInput
              bind:value={replaceText}
              id="{id}-replace"
              hideLabel
              labelText={replaceLabelText}
              placeholder={replaceLabelText}
              autocapitalize="off"
              autocomplete="off"
              autocorrect="off"
              spellcheck="false"
              on:keydown={handleReplaceKeydown}
            />
          </ActionBarItem>
          <ActionBarButton
            id="{id}-replace-one"
            labelText={replaceButtonText}
            disabled={hasNone}
            on:click={replaceOne}
          />
          <ActionBarButton
            id="{id}-replace-all"
            labelText={replaceAllButtonText}
            disabled={hasNone}
            on:click={replaceAll}
          />
        </ActionBar>
      {/if}
      <div
        class:bx--action-bar={true}
        class:bx--action-bar--flush={true}
        class:bx--action-bar--xs={size === "xs"}
        class:bx--action-bar--sm={size === "sm"}
        class:bx--action-bar--lg={size === "lg"}
        class:bx--code-find__close={true}
      >
        <ActionBarButton
          id="{id}-close"
          icon={Close}
          labelText={closeText}
          on:click={close}
        />
      </div>
    </div>
  </div>
{/if}
