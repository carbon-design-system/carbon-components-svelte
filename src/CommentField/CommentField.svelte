<script>
  /**
   * @typedef {import("../Mentions/Mentions.svelte").MentionTrigger} CommentFieldTrigger
   * @typedef {import("../Mentions/Mentions.svelte").Mention} CommentFieldMention
   */

  /**
   * @restProps {textarea}
   * @event {{ text: string; mentions: CommentFieldMention[] }} submit - Fires for "Send" and for Command or Control and Enter, with the text without the spaces around it. The field is then empty. Call `preventDefault()` to keep the text.
   * @event {null} cancel - Fires for "Cancel", and for Escape while `open` is set and there is no text. The field is then empty.
   * @slot {{}} end - Shown at the end of the field while the row with the buttons is closed, such as a button that marks a thread as done.
   */

  /** Specify the text of the comment */
  export let value = "";

  /**
   * The mentions in the text, in order. Set it with a `value` that has
   * mentions already, such as a comment to change. One whose name isn't at
   * its place in the text is dropped.
   * @type {CommentFieldMention[]}
   * @bindable writable
   */
  export let mentions = [];

  /**
   * Specify what can be mentioned, as the `triggers` of `Mentions`.
   * @type {ReadonlyArray<CommentFieldTrigger>}
   */
  export let triggers = [];

  /**
   * Set to `true` to show the row with the buttons also while there is no
   * text, such as for the first comment on something.
   */
  export let open = false;

  /** Specify the name of the field, which is also its placeholder */
  export let labelText = "Comment";

  /** Specify the text beside the buttons, such as who gets a message */
  export let helperText = "";

  /** Specify the text of the button that sends */
  export let sendText = "Send";

  /** Specify the text of the button that clears the field */
  export let cancelText = "Cancel";

  /** Specify the number of rows the field grows to before it scrolls */
  export let maxRows = 8;

  /** Set to `true` to disable the field */
  export let disabled = false;

  /** Set an id for the textarea */
  export let id = useId("comment-field");

  /**
   * Obtain a reference to the textarea.
   * @type {null | HTMLTextAreaElement}
   */
  export let ref = null;

  import { createEventDispatcher, setContext } from "svelte";
  import Button from "../Button/Button.svelte";
  import Mentions from "../Mentions/Mentions.svelte";
  import TextArea from "../TextArea/TextArea.svelte";
  import { FORM_CONTEXT_KEY } from "../constants/context-keys.js";
  import { fieldsetDisabled } from "../utils/fieldset-disabled.js";
  import { createIdScope, useId } from "../utils/id-scope.js";
  import { isImeComposition } from "../utils/ime-composition.js";

  const dispatch = createEventDispatcher();
  createIdScope(id);
  // One line has no room for the label of a fluid field.
  setContext(FORM_CONTEXT_KEY, { isFluid: false });

  let inDisabledFieldset = false;

  $: isDisabled = disabled || inDisabledFieldset;
  $: ({ class: rootClass, style: rootStyle, ...controlProps } = $$restProps);
  $: text = (value ?? "").trim();
  $: hasRow = open || (value ?? "") !== "";
  $: hasEnd = Boolean($$slots.end) && !hasRow;
  $: helperId = hasRow && helperText ? `${id}-helper` : undefined;
  $: describedBy =
    [helperId, $$restProps["aria-describedby"]].filter(Boolean).join(" ") ||
    undefined;

  function send() {
    if (!text || isDisabled) return;
    const start = value.length - value.trimStart().length;
    const detail = {
      text,
      mentions: mentions.map((mention) => ({
        ...mention,
        start: mention.start - start,
        end: mention.end - start,
      })),
    };
    // First, since the button goes away with the text, and the page may move
    // the focus on.
    ref?.focus();
    if (dispatch("submit", detail, { cancelable: true })) value = "";
  }

  function cancel() {
    ref?.focus();
    value = "";
    dispatch("cancel");
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    if (event.defaultPrevented || isImeComposition(event)) return;
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      if (!event.repeat) send();
    } else if (event.key === "Escape" && open && !text) {
      event.preventDefault();
      event.stopPropagation();
      cancel();
    }
  }
</script>

<div
  use:fieldsetDisabled={(value) => (inDisabledFieldset = value)}
  class:bx--comment-field={true}
  class:bx--comment-field--disabled={isDisabled}
  class:bx--comment-field--open={hasRow}
  class:bx--comment-field--with-end={hasEnd}
  class={rootClass ?? ""}
  style={rootStyle}
>
  <div class:bx--comment-field__top={true}>
    <TextArea
      bind:ref
      bind:value
      {id}
      hideLabel
      grow
      rows={1}
      {maxRows}
      {labelText}
      placeholder={labelText}
      {disabled}
      dir={value ? "auto" : undefined}
      {...controlProps}
      aria-describedby={describedBy}
      on:change
      on:input
      on:keydown
      on:keyup
      on:focus
      on:blur
      on:paste
      on:keydown={handleKeydown}
    />
    {#if hasEnd}
      <div class:bx--comment-field__end={true}><slot name="end" /></div>
    {/if}
  </div>
  {#if triggers.length > 0 || mentions.length > 0}
    <Mentions field={ref} {value} {triggers} bind:mentions />
  {/if}
  {#if hasRow}
    <div class:bx--comment-field__row={true}>
      {#if helperText}
        <div id={helperId} dir="auto" class:bx--comment-field__helper={true}>
          {helperText}
        </div>
      {/if}
      <div class:bx--comment-field__buttons={true}>
        <Button
          kind="ghost"
          size="field"
          disabled={isDisabled}
          on:click={cancel}>{cancelText}</Button
        >
        <Button
          size="field"
          disabled={isDisabled || !text}
          aria-describedby={helperId}
          on:click={send}>{sendText}</Button
        >
      </div>
    </div>
  {/if}
</div>
