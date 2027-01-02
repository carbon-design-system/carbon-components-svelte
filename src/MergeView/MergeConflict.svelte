<script>
  /** @type {import("./merge-texts.js").MergePart} */
  export let part;

  /** @type {import("./conflict-states.js").MergeChoice | undefined} */
  export let choice;
  export let isEditing = false;

  /**
   * The lines in the result.
   * @type {ReadonlyArray<string>}
   */
  export let lines;

  /** The number of the first one. */
  export let from = 1;
  export let digits = 1;

  /** @type {{ current: string; incoming: string }} */
  export let names;

  /** @type {Record<"base" | "current" | "incoming", import("../DiffViewer/diff-rows.js").DiffToken[][]>} */
  export let tokens;

  /** @type {undefined | ((code: string, language: string) => ReadonlyArray<import("../DiffViewer/diff-rows.js").DiffToken> | undefined)} */
  export let highlight = undefined;
  export let language = "";

  /** @type {{ title: string; own: string; use: string; undo: string; edit: string; cancel: string }} */
  export let texts;

  /** @type {(name: string) => string} */
  export let useLabel;

  /** @type {(count: number, locale?: string) => string} */
  export let removedText;

  /** @type {(count: number, locale?: string) => string} */
  export let moreText;

  /** @type {(change: "added" | "removed") => string} */
  export let lineDescription;

  import { createEventDispatcher, tick } from "svelte";
  import Button from "../Button/Button.svelte";
  import CodeEditor from "../CodeEditor/CodeEditor.svelte";
  import { tokenizeLines } from "../DiffViewer/diff-rows.js";
  import { focusQuietly } from "../utils/focus.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import MergeLines from "./MergeLines.svelte";
  import { linesOf } from "./merge-texts.js";

  const localeContext = getLocaleContext();
  /** @type {import("svelte").EventDispatcher<{ update: Partial<Pick<import("./conflict-states.js").ConflictState, "choice" | "isEditing">> }>} */
  const dispatch = createEventDispatcher();

  const SIDES = /** @type {const} */ (["current", "incoming"]);

  /** @type {null | HTMLDivElement} */
  let ref = null;
  /** @type {null | HTMLTextAreaElement} */
  let editorRef = null;
  /**
   * What the user typed stays when they cancel.
   * @type {string | undefined}
   */
  let draft;

  $: isOpen = isEditing || choice === undefined;
  $: ownTokens =
    choice?.from === "own"
      ? tokenizeLines(choice.lines.join("\n"), highlight, language)
      : [];

  /** @param {"use" | "undo" | "edit"} button */
  function focusButton(button) {
    const target = ref?.querySelector(`[data-merge-button="${button}"]`);
    if (target instanceof HTMLElement) focusQuietly(target);
  }

  /** @param {typeof choice} next */
  async function choose(next) {
    dispatch("update", { choice: next, isEditing: false });
    await tick();
    focusButton(next ? "undo" : "use");
  }

  async function edit() {
    draft ??= [...part.current, ...part.incoming].join("\n");
    dispatch("update", { isEditing: true });
    await tick();
    editorRef?.focus();
  }

  async function cancel() {
    dispatch("update", { isEditing: false });
    await tick();
    focusButton("edit");
  }
</script>

<div
  bind:this={ref}
  role="group"
  aria-label={texts.title}
  tabindex="-1"
  data-merge-open={isOpen}
  class:bx--merge-view__conflict={true}
  class:bx--merge-view__conflict--open={isOpen}
  on:focusin
>
  {#if choice && !isOpen}
    <div class:bx--merge-view__row={true}>
      <span class:bx--merge-view__side={true}
        >{choice.from === "own" ? texts.own : names[choice.from]}</span
      >
      {#if choice.from === "own"}
        <Button
          kind="ghost"
          size="small"
          data-merge-button="edit"
          on:click={edit}>{texts.edit}</Button
        >
      {/if}
      <Button
        kind="ghost"
        size="small"
        data-merge-button="undo"
        on:click={() => choose(undefined)}>{texts.undo}</Button
      >
    </div>
    {#if lines.length > 0}
      <MergeLines
        {moreText}
        {lines}
        {from}
        {digits}
        tokens={choice.from === "own" ? ownTokens : tokens[choice.from]}
        tokensFrom={choice.from === "own" ? 0 : part[`${choice.from}Start`]}
      />
    {:else if part.base.length > 0}
      <p class:bx--merge-view__removed={true}>
        {removedText(part.base.length, $localeContext.locale)}
      </p>
    {/if}
  {:else}
    <div class:bx--merge-view__row={true}>
      <span class:bx--merge-view__side={true} class:bx--merge-view__title={true}
        >{texts.title}</span
      >
      {#if isEditing}
        <Button kind="ghost" size="small" on:click={cancel}
          >{texts.cancel}</Button
        >
      {:else}
        <Button
          kind="ghost"
          size="small"
          data-merge-button="edit"
          on:click={edit}>{texts.edit}</Button
        >
      {/if}
    </div>
    {#if part.base.length > 0}
      <MergeLines
        {moreText}
        lines={part.base}
        {from}
        {digits}
        change="removed"
        tokens={tokens.base}
        tokensFrom={part.baseStart}
        {lineDescription}
      />
    {/if}
    {#each SIDES as side (side)}
      <div class:bx--merge-view__row={true}>
        <span class:bx--merge-view__side={true}>{names[side]}</span>
        <Button
          kind="ghost"
          size="small"
          data-merge-button="use"
          aria-label={useLabel(names[side])}
          on:click={() => choose({ from: side })}>{texts.use}</Button
        >
      </div>
      {#if part[side].length > 0}
        <MergeLines
          {moreText}
          lines={part[side]}
          {digits}
          change="added"
          against={part.base}
          tokens={tokens[side]}
          tokensFrom={part[`${side}Start`]}
          {lineDescription}
        />
      {:else}
        <p class:bx--merge-view__removed={true}>
          {removedText(part.base.length, $localeContext.locale)}
        </p>
      {/if}
    {/each}
    {#if isEditing}
      <div class:bx--merge-view__row={true}>
        <span class:bx--merge-view__side={true}>{texts.own}</span>
        <Button
          kind="ghost"
          size="small"
          aria-label={useLabel(texts.own)}
          on:click={() => choose({ from: "own", lines: linesOf(draft ?? "") })}
          >{texts.use}</Button
        >
      </div>
      <CodeEditor
        flush
        hideLabel
        height="auto"
        labelText={texts.own}
        {highlight}
        {language}
        bind:value={draft}
        bind:ref={editorRef}
      />
    {/if}
  {/if}
</div>
