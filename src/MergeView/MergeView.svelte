<script>
  /**
   * @typedef {{ text: string; name: string }} MergeViewVersion
   * @typedef {{ type: string | null; text: string }} MergeViewToken
   * @event {{ result: string; openCount: number }} change - Dispatched when the user decides a conflict, or opens it again.
   * @restProps {div}
   */

  /** Specify the text that both versions started from */
  export let base = "";

  /**
   * Specify the version that the other one goes into, such as the branch or
   * what the server has now, and its name.
   * @type {MergeViewVersion}
   */
  export let current = { text: base, name: "" };

  /**
   * Specify the version that comes in, and its name, such as a person.
   * @type {MergeViewVersion}
   */
  export let incoming = { text: base, name: "" };

  /**
   * The merged text. An open conflict has the lines of `base` in it, so save it
   * only when `openCount` is 0.
   * @bindable readonly
   */
  export let result = base;

  /**
   * The number of conflicts that are left to decide.
   * @bindable readonly
   */
  export let openCount = 0;

  /** Specify the name of the file. It names the view for screen readers too. */
  export let fileName = "";

  /** Specify the accessible name of a view without a `fileName` */
  export let labelText = "Merge";

  /**
   * Specify the level of the heading with the file's name. Defaults to one
   * below the enclosing `Section`, otherwise to 3.
   * @type {1 | 2 | 3 | 4 | 5 | 6 | undefined}
   */
  export let headingLevel = undefined;

  /**
   * Specify a function that returns the tokens of each text, such as
   * `tokenize` from `carbon-components-svelte/syntax`, to color the code.
   * Load `css/syntax.css` and `css/syntax-tokens.css` for the colors.
   * @type {undefined | ((code: string, language: string) => ReadonlyArray<MergeViewToken> | undefined)}
   */
  export let highlight = undefined;

  /** Specify the language that `highlight` gets, such as `"ts"` */
  export let language = "";

  /**
   * Specify how many unchanged lines to show before and after a change. The
   * others are folded. Set it to `Infinity` to show the whole file.
   */
  export let contextLines = 3;

  /** @type {(open: number, total: number, locale?: string) => string} */
  const defaultCountText = (open, total, locale) => {
    if (total === 0) return "No conflicts";
    if (open > 0)
      return `${open.toLocaleString(locale)} of ${total.toLocaleString(locale)} open`;
    const count = total.toLocaleString(locale);
    return total === 1
      ? `${count} conflict resolved`
      : `All ${count} conflicts resolved`;
  };

  /**
   * Specify the text after the file's name.
   * `locale` is the one of `setLocaleContext`.
   * @type {(open: number, total: number, locale?: string) => string}
   */
  export let countText = defaultCountText;

  /** @type {(number: number, total: number, locale?: string) => string} */
  const defaultConflictText = (number, total, locale) =>
    `Conflict ${number.toLocaleString(locale)} of ${total.toLocaleString(locale)}`;

  /**
   * Specify the title of a conflict.
   * `locale` is the one of `setLocaleContext`.
   * @type {(number: number, total: number, locale?: string) => string}
   */
  export let conflictText = defaultConflictText;

  /** @type {(count: number, locale?: string) => string} */
  const defaultFoldText = (count, locale) =>
    `${count.toLocaleString(locale)} unchanged lines`;

  /**
   * Specify the text of the button that shows folded lines.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let foldText = defaultFoldText;

  /** @type {(count: number, locale?: string) => string} */
  const defaultMoreText = (count, locale) =>
    `${count.toLocaleString(locale)} more lines`;

  /**
   * Specify the text of the button that shows the rest of a long change. More
   * than 200 lines show only the first 100.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let moreText = defaultMoreText;

  /** @type {(count: number, locale?: string) => string} */
  const defaultRemovedText = (count, locale) =>
    `${count.toLocaleString(locale)} ${count === 1 ? "line" : "lines"} removed`;

  /**
   * Specify the text in place of lines that a version removed.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let removedText = defaultRemovedText;

  /** Specify who made a change that is in both versions */
  export let bothText = "Both";

  /** Specify the name of the text that the user edits */
  export let ownText = "Your text";

  /** Specify the text of the button that takes a version */
  export let useText = "Use";

  /** @type {(name: string) => string} */
  const defaultUseLabel = (name) => `Use ${name}`;

  /**
   * Specify what screen readers hear as the name of that button.
   * @type {(name: string) => string}
   */
  export let useLabel = defaultUseLabel;

  /** Specify the text of the button that opens a decided conflict again */
  export let undoText = "Undo";

  /** Specify the text of the button to write other lines */
  export let editText = "Edit";

  /** Specify the text of the button that closes the editor */
  export let cancelText = "Cancel";

  /** Specify the description of the button to the previous open conflict */
  export let previousText = "Previous conflict";

  /** Specify the description of the button to the next open conflict */
  export let nextText = "Next conflict";

  /** @type {(change: "added" | "removed") => string} */
  const defaultLineDescription = (change) =>
    change === "added" ? "Added" : "Before";

  /**
   * Specify what screen readers say before a line of a version, and before one
   * of `base`.
   * @type {(change: "added" | "removed") => string}
   */
  export let lineDescription = defaultLineDescription;

  import { createEventDispatcher, getContext, tick } from "svelte";
  import Button from "../Button/Button.svelte";
  import { tokenizeLines } from "../DiffViewer/diff-rows.js";
  import BuiltinArrowDown from "../icons/ArrowDown.svelte";
  import BuiltinArrowUp from "../icons/ArrowUp.svelte";
  import BuiltinRowExpand from "../icons/RowExpand.svelte";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { scrollBelow, uncoverFocus } from "../utils/scroll-below.js";
  import { sticky } from "../utils/sticky.js";
  import { titleWhenTruncated } from "../utils/title-when-truncated.js";
  import MergeConflict from "./MergeConflict.svelte";
  import MergeLines from "./MergeLines.svelte";
  import { createConflictStates } from "./conflict-states.js";
  import { joinParts, mergedLines, mergeLines } from "./merge-texts.js";

  const localeContext = getLocaleContext();
  const {
    ArrowDown = BuiltinArrowDown,
    ArrowUp = BuiltinArrowUp,
    RowExpand = BuiltinRowExpand,
  } = getIconContext();

  /** A fold takes a row itself, so a shorter one saves little. */
  const MIN_FOLD = 4;

  const dispatch = createEventDispatcher();
  const nameId = useId("merge-view");
  const readStates = createConflictStates();

  // Undefined outside a `Section`; `$sectionLevel` is read only when it is set.
  /** @type {import("svelte/store").Readable<1 | 2 | 3 | 4 | 5 | 6>} */
  const sectionLevel = getContext("carbon:Section");

  /** @type {null | HTMLElement} */
  let ref = null;
  /** The conflict that had the focus last. */
  let lastId = 0;
  /** @type {null | HTMLElement} */
  let headerRef = null;

  $: headingTag = `h${
    headingLevel ?? (sectionLevel ? Math.min($sectionLevel + 1, 6) : 3)
  }`;

  $: currentText = current.text;
  $: incomingText = incoming.text;
  $: merge = mergeLines(base, currentText, incomingText);
  $: states = readStates(merge.parts);
  $: opened = closeFolds(merge);
  $: blocks = toBlocks(merge, states);
  $: result = joinParts(merge, (_, index) => blocks[index].lines);
  $: total = states.length;
  $: openCount = states.filter(isOpen).length;
  $: lastBlock = blocks[blocks.length - 1];
  $: digits = String(
    lastBlock ? lastBlock.from + lastBlock.lines.length - 1 : 0,
  ).length;
  $: names = { current: current.name, incoming: incoming.name };
  $: tokens = {
    base: tokenizeLines(base, highlight, language),
    current: tokenizeLines(currentText, highlight, language),
    incoming: tokenizeLines(incomingText, highlight, language),
  };
  $: folder = fileName.slice(0, fileName.lastIndexOf("/") + 1);

  /** @param {import("./conflict-states.js").ConflictState} state */
  function isOpen({ choice, isEditing }) {
    return !choice || isEditing;
  }

  /**
   * Other texts have other folds.
   * @param {unknown} _merge
   * @returns {Record<string, boolean>}
   */
  function closeFolds(_merge) {
    return {};
  }

  /**
   * @param {import("./merge-texts.js").MergePart} part
   * @param {import("./conflict-states.js").MergeChoice | undefined} choice
   */
  function linesOfPart(part, choice) {
    if (!choice) return mergedLines(part);
    return choice.from === "own" ? choice.lines : part[choice.from];
  }

  /**
   * @param {import("./merge-texts.js").Merge} merge
   * @param {ReadonlyArray<import("./conflict-states.js").ConflictState>} states
   */
  function toBlocks({ parts }, states) {
    let from = 1;
    let conflicts = 0;
    return parts.map((part, index) => {
      const state = part.kind === "conflict" ? states[conflicts++] : undefined;
      const lines = linesOfPart(
        part,
        state && !isOpen(state) ? state.choice : undefined,
      );
      const block = {
        key: state ? `conflict ${state.id}` : `lines ${index}`,
        part,
        state,
        number: conflicts,
        lines,
        from,
      };
      from += lines.length;
      return block;
    });
  }

  /**
   * The unchanged lines that are far from a change.
   * @param {(typeof blocks)[number]} block
   * @param {number} index
   * @param {number} count
   * @param {number} context
   */
  function foldOf({ lines }, index, count, context) {
    const near = Math.max(0, context);
    const head = index === 0 ? 0 : near;
    const tail = index === count - 1 ? 0 : near;
    const hidden = lines.length - head - tail;
    return hidden < MIN_FOLD
      ? undefined
      : {
          hidden,
          head: lines.slice(0, head),
          tail: lines.slice(head + hidden),
        };
  }

  /**
   * @param {number} id
   * @param {Partial<import("./conflict-states.js").ConflictState>} changes
   */
  async function update(id, changes) {
    const before = openCount;
    states = states.map((state) =>
      state.id === id ? Object.assign(state, changes) : state,
    );
    await tick();
    if (openCount !== before) dispatch("change", { result, openCount });
  }

  /**
   * @param {string} key
   * @param {number} line
   */
  async function openFold(key, line) {
    opened = { ...opened, [key]: true };
    await tick();
    // The button is gone, so the focus moves to the first line it showed.
    const target = ref?.querySelector(`[data-line="${line}"]`);
    if (!(target instanceof HTMLElement)) return;
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }

  /** @param {1 | -1} step */
  function go(step) {
    const last = states.findIndex(({ id }) => id === lastId);
    const open = states.filter(isOpen);
    if (!ref || open.length === 0) return;
    const ordered = step > 0 ? open : open.reverse();
    const next =
      last === -1
        ? ordered[0]
        : (ordered.find((state) => (states.indexOf(state) - last) * step > 0) ??
          ordered[0]);
    const target =
      ref.querySelectorAll("[data-merge-open]")[states.indexOf(next)];
    if (!(target instanceof HTMLElement)) return;
    target.focus({ preventScroll: true });
    if (headerRef) scrollBelow(headerRef, target, "nearest");
  }

  /** @param {FocusEvent} event */
  function handleFocusin({ target }) {
    if (headerRef && target instanceof Element) uncoverFocus(headerRef, target);
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    if (event.key !== "F7") return;
    event.preventDefault();
    go(event.shiftKey ? -1 : 1);
  }
</script>

<div
  bind:this={ref}
  role="group"
  aria-label={fileName ? undefined : labelText}
  aria-labelledby={fileName ? nameId : undefined}
  {...$$restProps}
  class={[
    "bx--merge-view bx--diff-viewer bx--diff-viewer--wrap",
    $$restProps.class,
  ]
    .filter(Boolean)
    .join(" ")}
  on:keydown={handleKeydown}
>
  <div
    bind:this={headerRef}
    use:sticky={{ offset: "stack", covers: false }}
    class:bx--diff-viewer__header={true}
    class:bx--merge-view__header={true}
  >
    <div class:bx--merge-view__file={true}>
      {#if fileName}
        <svelte:element
          this={headingTag}
          id={nameId}
          class:bx--diff-viewer__name={true}
        >
          <bdi dir="ltr"
            >{#if folder}<span class:bx--diff-viewer__folder={true}
                >{folder}</span
              >{/if}{fileName.slice(folder.length)}</bdi
          >
        </svelte:element>
      {/if}
      <span role="status" class:bx--diff-viewer__note={true}
        >{countText(openCount, total, $localeContext.locale)}</span
      >
    </div>
    {#if total > 0}
      <div class:bx--merge-view__steps={true}>
        <Button
          kind="ghost"
          size="small"
          icon={ArrowUp}
          iconDescription={previousText}
          tooltipAlignment="end"
          disabled={openCount === 0}
          on:click={() => go(-1)}
        />
        <Button
          kind="ghost"
          size="small"
          icon={ArrowDown}
          iconDescription={nextText}
          tooltipAlignment="end"
          disabled={openCount === 0}
          on:click={() => go(1)}
        />
      </div>
    {/if}
  </div>
  <div
    dir="ltr"
    on:focusin={handleFocusin}
    class:bx--diff-viewer__lines={true}
    class:bx--merge-view__lines={true}
    style:--ccs-diff-viewer-digits={digits}
  >
    {#each blocks as block, index (block.key)}
      {@const { key, part, state, lines, from } = block}
      {#if state}
        <MergeConflict
          {part}
          {lines}
          {from}
          {digits}
          {names}
          {tokens}
          {highlight}
          {language}
          choice={state.choice}
          isEditing={state.isEditing}
          texts={{
            title: conflictText(block.number, total, $localeContext.locale),
            own: ownText,
            use: useText,
            undo: undoText,
            edit: editText,
            cancel: cancelText,
          }}
          {useLabel}
          {removedText}
          {moreText}
          {lineDescription}
          on:update={({ detail }) => update(state.id, detail)}
          on:focusin={() => (lastId = state.id)}
        />
      {:else if part.kind === "same"}
        {@const fold = opened[key]
          ? undefined
          : foldOf(block, index, blocks.length, contextLines)}
        {#if fold}
          {#if fold.head.length > 0}
            <MergeLines
              lines={fold.head}
              {from}
              {digits}
              tokens={tokens.current}
              tokensFrom={part.currentStart}
            />
          {/if}
          <button
            type="button"
            class:bx--diff-viewer__fold={true}
            on:click={() => openFold(key, from + fold.head.length)}
          >
            <RowExpand />
            <span dir="auto"
              >{foldText(fold.hidden, $localeContext.locale)}</span
            >
          </button>
          {#if fold.tail.length > 0}
            <MergeLines
              lines={fold.tail}
              from={from + fold.head.length + fold.hidden}
              {digits}
              tokens={tokens.current}
              tokensFrom={part.currentStart + fold.head.length + fold.hidden}
            />
          {/if}
        {:else}
          <MergeLines
            {lines}
            {from}
            {digits}
            tokens={tokens.current}
            tokensFrom={part.currentStart}
          />
        {/if}
      {:else if part.kind !== "conflict"}
        {@const note = part.kind === "both" ? bothText : names[part.kind]}
        {#if lines.length > 0}
          <MergeLines
            {lines}
            {from}
            {digits}
            {note}
            {moreText}
            tokens={part.kind === "incoming" ? tokens.incoming : tokens.current}
            tokensFrom={part.kind === "incoming"
              ? part.incomingStart
              : part.currentStart}
          />
        {:else}
          <button
            type="button"
            aria-expanded={!!opened[key]}
            class:bx--diff-viewer__fold={true}
            on:click={() => (opened = { ...opened, [key]: !opened[key] })}
          >
            <RowExpand />
            <span dir="auto"
              >{removedText(part.base.length, $localeContext.locale)}</span
            >
            <span
              dir="auto"
              class:bx--merge-view__who={true}
              use:titleWhenTruncated>{note}</span
            >
          </button>
          {#if opened[key]}
            <MergeLines
              lines={part.base}
              {digits}
              {moreText}
              change="removed"
              tokens={tokens.base}
              tokensFrom={part.baseStart}
              {lineDescription}
            />
          {/if}
        {/if}
      {/if}
    {/each}
  </div>
</div>
