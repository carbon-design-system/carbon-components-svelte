<script>
  /**
   * @event {{ value: string; source: "enter" | "delimiter" | "paste" | "blur" }} add - Cancelable. Dispatched before a tag is added; call `preventDefault()` to keep it out.
   * @event {{ value: string; index: number }} remove - Cancelable. Dispatched before a tag is removed; call `preventDefault()` to keep it.
   * @event {{ value: string; reason: "duplicate" | "max" | "validate"; message?: string }} invalid - Dispatched when a value is rejected.
   * @event {string[]} change - Dispatched after tags are added or removed.
   * @slot {{ tag: string; index: number; props: { filter: boolean; disabled: boolean; value: string; title: string; maxWidth: string; }; }} tag
   * @restProps {input}
   */

  /**
   * Specify the tags.
   * Follows the field when the owning form resets.
   * @type {string[]}
   * @bindable writable
   */
  export let value = [];

  /**
   * Set the size of the field. Tags scale with it.
   * Inherits the parent `Form` size when unset.
   * Also accepts Carbon v11's `"md"` (the 40px default, which overrides a
   * `Form` size) and `"lg"` (`"xl"`).
   * @type {"xs" | "sm" | "md" | "lg" | "xl" | undefined}
   */
  export let size = undefined;

  /** Specify the placeholder text */
  export let placeholder = "";

  /** Set to `true` to disable the field and its tags */
  export let disabled = false;

  /** Set to `true` to show the tags without letting users add or remove any */
  export let readonly = false;

  /**
   * Set to `true` to require at least one tag. A wrapping `<form>` blocks
   * submission until there is one, and the field shows its invalid state with
   * `requiredText` instead of the browser's error bubble.
   */
  export let required = false;

  /** Specify the label text */
  export let labelText = "";

  /** Set to `true` to visually hide the label text */
  export let hideLabel = false;

  /** Specify the helper text */
  export let helperText = "";

  /** Set to `true` to indicate an invalid state */
  export let invalid = false;

  /** Specify the invalid state text */
  export let invalidText = "";

  /** Set to `true` to indicate a warning state */
  export let warn = false;

  /** Specify the warning state text */
  export let warnText = "";

  /**
   * Where the tags render: `"inline"` inside the field, ahead of the text
   * input, or `"below"` the field, for long lists.
   * @type {"inline" | "below"}
   */
  export let tagPlacement = "inline";

  /**
   * Characters (or a pattern) that split typed or pasted text into tags.
   * Enter always adds the current text; pasted line breaks always split.
   * @type {string | string[] | RegExp}
   */
  export let delimiter = ",";

  /** Set to `false` to paste text as-is instead of splitting it into tags */
  export let addOnPaste = true;

  /** Set to `true` to add the current text as a tag when the field loses focus */
  export let addOnBlur = false;

  /**
   * Transform raw text into a tag before it's checked and added.
   * Return an empty string to skip it.
   * @type {(raw: string) => string}
   */
  export let normalize = (raw) => raw.trim();

  /** Set to `true` to allow the same tag more than once */
  export let allowDuplicates = false;

  /**
   * Decide whether two tags are duplicates.
   * Defaults to a case-insensitive comparison.
   * @type {(a: string, b: string) => boolean}
   */
  export let isDuplicate = (a, b) => a.toLowerCase() === b.toLowerCase();

  /**
   * Check a tag before it's added. Return `true` to accept it, or a message
   * to reject it. Returning `false` rejects it with `invalidTagText`.
   * @type {(tag: string) => boolean | string}
   */
  export let validate = () => true;

  /**
   * Maximum number of tags.
   * @type {number | undefined}
   */
  export let max = undefined;

  /** Specify the accessible name prefix of each tag's remove button */
  export let removeTagText = "Remove";

  /** Specify the message shown when a duplicate tag is rejected */
  export let duplicateText = "This tag has already been added";

  /**
   * Specify the invalid state text shown when a required field without tags
   * blocks submission. Cleared on the next edit. `invalid` and
   * `invalidText` take precedence.
   */
  export let requiredText = "Add at least one tag";

  /** Specify the message shown when `validate` rejects a tag without one */
  export let invalidTagText = "This tag isn't valid";

  /** Specify the message shown when a tag is rejected at `max` */
  export let maxText = "You've reached the maximum number of tags";

  /** Specify the visually hidden keyboard instructions read with the field */
  export let instructionsText =
    "Press Enter to add a tag. Press Backspace in an empty field to move to the tags, then Delete to remove one.";

  /**
   * Announcement after tags are added.
   * `locale` is the one of `setLocaleContext`.
   * @type {(tags: string[], count: number, locale?: string) => string}
   */
  export let addedText = (tags, count, locale) =>
    `${tags.length === 1 ? tags[0] : `${tags.length.toLocaleString(locale)} tags`} added. ${count.toLocaleString(locale)} ${count === 1 ? "tag" : "tags"}.`;

  /**
   * Announcement after a tag is removed.
   * `locale` is the one of `setLocaleContext`.
   * @type {(tag: string, count: number, locale?: string) => string}
   */
  export let removedText = (tag, count, locale) =>
    `${tag} removed. ${count.toLocaleString(locale)} ${count === 1 ? "tag" : "tags"}.`;

  /** Set an id for the text input */
  export let id = useId("tag-input");

  /**
   * Specify a name to submit each tag as a hidden input with the form.
   * @type {string | undefined}
   */
  export let name = undefined;

  /**
   * Obtain a reference to the text input element.
   * @bindable readonly
   * @type {null | HTMLInputElement}
   */
  export let ref = null;

  import { createEventDispatcher, getContext, onMount, tick } from "svelte";
  import Tag from "../Tag/Tag.svelte";
  import TagSet from "../TagSet/TagSet.svelte";
  import { FORM_SIZE_CONTEXT_KEY } from "../constants/context-keys.js";
  import BuiltinEditOff from "../icons/EditOff.svelte";
  import BuiltinWarningAltFilled from "../icons/WarningAltFilled.svelte";
  import BuiltinWarningFilled from "../icons/WarningFilled.svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import {
    buildFieldIds,
    joinDescribedBy,
    resolveStatusDescribedBy,
    resolveValidationVisibility,
  } from "../utils/field-status.js";
  import { fieldsetDisabled } from "../utils/fieldset-disabled.js";
  import { formReset } from "../utils/form-reset.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import {
    getLayoutDirection,
    resolveLayoutDirection,
  } from "../utils/layout-direction.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { setRequiredDraft } from "../utils/required-draft.js";
  import { requiredInvalid } from "../utils/required-invalid.js";
  import { normalizeFieldSize } from "../utils/size-aliases.js";

  const localeContext = getLocaleContext();
  const {
    EditOff = BuiltinEditOff,
    WarningAltFilled = BuiltinWarningAltFilled,
    WarningFilled = BuiltinWarningFilled,
  } = getIconContext();

  // A disabled `<fieldset>` around the component disables it too.
  let inDisabledFieldset = false;
  $: effectiveDisabled = disabled || inDisabledFieldset;

  const dispatch = createEventDispatcher();

  /** @type {undefined | import("svelte/store").Readable<undefined | "xs" | "sm" | "md" | "xl">} */
  const formSize = getContext(FORM_SIZE_CONTEXT_KEY);
  const layoutDirection = getLayoutDirection();
  $: effectiveSize = normalizeFieldSize(size ?? $formSize);
  /** @type {"xs" | "sm" | "lg" | "default"} */
  $: tagSize =
    effectiveSize === "xs" || effectiveSize === "sm"
      ? effectiveSize
      : effectiveSize === "xl"
        ? "lg"
        : "default";

  // Restored when the owning form resets.
  const initialValue = value.slice();

  /** @type {null | HTMLDivElement} */
  let rootRef = null;
  /** @type {null | HTMLDivElement} */
  let fieldRef = null;
  let draft = "";
  let focused = false;
  // Messages go to the page's shared live region, or into the dialog this
  // field is in. A repeat is its own message, so it is announced too.
  const status = createAnnouncerChannel(() => rootRef);
  const announceStatus = status.announce;
  onMount(status.connect);
  /**
   * Message for the most recent rejected value, or for no value when one is
   * required; cleared on the next edit.
   */
  let rejectionText = "";

  $: interactive = !effectiveDisabled && !readonly;
  $: ({ showInvalid, showWarn } = resolveValidationVisibility({
    invalid: invalid || !!rejectionText,
    warn,
    disabled: effectiveDisabled,
    readonly,
  }));
  $: errorText = invalid ? invalidText : rejectionText;
  $: ({ helperId, errorId, warnId } = buildFieldIds(id));
  $: instructionsId = `instructions-${id}`;

  // `required` alone is satisfied by text that isn't a tag yet, and that
  // text isn't submitted.
  $: setRequiredDraft(
    ref,
    required && value.length === 0 && draft !== "" ? requiredText : "",
  );

  $: delimiterPattern =
    delimiter instanceof RegExp
      ? // `g` and `y` would make the paste check depend on `lastIndex`.
        new RegExp(delimiter.source, delimiter.flags.replace(/[gy]/g, ""))
      : new RegExp(
          (Array.isArray(delimiter) ? delimiter : [delimiter])
            .filter(Boolean)
            .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
            .join("|") || "$^",
        );

  // Rejoins rejected pieces that go back into the text input.
  $: joiner =
    typeof delimiter === "string"
      ? delimiter
      : Array.isArray(delimiter) && delimiter[0]
        ? delimiter[0]
        : ",";

  /** @type {(text: string, pattern?: RegExp) => string[]} */
  function split(text, pattern = delimiterPattern) {
    // `split` puts each capture group's text between the pieces; drop it.
    // An empty match has one entry per group, plus the match itself.
    const stride =
      new RegExp(`${pattern.source}|`, pattern.flags).exec("")?.length ?? 1;
    return text.split(pattern).filter((_, i) => i % stride === 0);
  }

  /**
   * @param {"duplicate" | "max" | "validate"} reason
   * @param {string} tag
   * @param {string} [message]
   */
  function reject(reason, tag, message) {
    rejectionText =
      reason === "duplicate"
        ? duplicateText
        : reason === "max"
          ? maxText
          : (message ?? "");
    dispatch("invalid", { value: tag, reason, message });
  }

  /**
   * Run raw strings through normalize, duplicate, max, validate, and the
   * cancelable `add` event, then add the accepted ones in one assignment.
   * Returns the raw strings that were rejected.
   *
   * @param {string[]} raws
   * @param {"enter" | "delimiter" | "paste" | "blur"} source
   * @returns {string[]}
   */
  function addTags(raws, source) {
    /** @type {string[]} */
    const accepted = [];
    /** @type {string[]} */
    const rejected = [];

    for (const raw of raws) {
      const tag = normalize(raw);
      if (!tag) continue;

      if (
        !allowDuplicates &&
        [...value, ...accepted].some((existing) => isDuplicate(existing, tag))
      ) {
        reject("duplicate", tag);
        rejected.push(raw);
        continue;
      }

      if (max != null && value.length + accepted.length >= max) {
        reject("max", tag);
        rejected.push(raw);
        continue;
      }

      const result = validate(tag);
      if (result !== true) {
        reject(
          "validate",
          tag,
          (typeof result === "string" && result) || invalidTagText,
        );
        rejected.push(raw);
        continue;
      }

      if (!dispatch("add", { value: tag, source }, { cancelable: true })) {
        rejected.push(raw);
        continue;
      }

      accepted.push(tag);
    }

    if (accepted.length > 0) {
      if (rejected.length === 0) rejectionText = "";
      value = [...value, ...accepted];
      announceStatus(addedText(accepted, value.length, $localeContext.locale));
      dispatch("change", value);
    }

    return rejected;
  }

  /**
   * Set the text input's value, writing the DOM too. Not `bind:value`:
   * Svelte 3 and 4 run its listener after `on:input`, which would undo a
   * value set while splitting typed text.
   * @param {string} next
   */
  function setDraft(next) {
    draft = next;
    if (ref && ref.value !== next) ref.value = next;
  }

  /** @param {"enter" | "delimiter" | "blur"} source */
  function commitDraft(source) {
    if (!draft.trim()) return;
    const rejected = addTags([draft], source);
    setDraft(rejected[0] ?? "");
  }

  /** @param {{ detail: { index: number } }} event */
  function handleTagClose({ detail }) {
    if (!interactive) return;
    const { index } = detail;
    const tag = value[index];
    if (tag === undefined) return;
    if (!dispatch("remove", { value: tag, index }, { cancelable: true })) {
      return;
    }

    const hadFocus = rootRef?.contains(document.activeElement);
    value = value.filter((_, i) => i !== index);
    rejectionText = "";
    announceStatus(removedText(tag, value.length, $localeContext.locale));
    dispatch("change", value);

    // With no tag left to take focus, keep it in the field. `TagSet` moves
    // focus to a neighbouring tag otherwise.
    if (hadFocus && value.length === 0) tick().then(() => ref?.focus());
  }

  /** @type {(index: number) => void} */
  function focusTag(index) {
    const buttons = rootRef?.querySelectorAll(
      ".bx--tag__close-icon:not(:disabled)",
    );
    if (!buttons?.length) return;
    /** @type {HTMLElement} */ (
      buttons[index < 0 ? buttons.length + index : index]
    )?.focus();
  }

  /**
   * The arrow key that points to the tags, at the field's inline start:
   * ArrowLeft, or ArrowRight under `dir="rtl"`. Read when the key arrives.
   * @param {string} key
   */
  function pointsToTags(key) {
    if (key !== "ArrowLeft" && key !== "ArrowRight") return false;
    const rtl = resolveLayoutDirection($layoutDirection, ref) === "rtl";
    return key === (rtl ? "ArrowRight" : "ArrowLeft");
  }

  /** @param {KeyboardEvent} event */
  function handleInputKeydown(event) {
    // Enter that commits an IME composition is not an add.
    if (isImeComposition(event) || !interactive) return;

    if (event.key === "Enter") {
      if (!draft.trim()) return;
      event.preventDefault();
      commitDraft("enter");
      return;
    }

    const atStart =
      ref?.selectionStart === 0 && ref?.selectionEnd === 0 && value.length > 0;

    // A held Backspace that just emptied the field must not run on into the
    // tags: only a fresh press moves there.
    if (event.key === "Backspace" && atStart && !event.repeat) {
      event.preventDefault();
      focusTag(-1);
    } else if (atStart && pointsToTags(event.key)) {
      event.preventDefault();
      focusTag(-1);
    } else if (event.key === "Home" && draft === "" && value.length > 0) {
      event.preventDefault();
      focusTag(0);
    }
  }

  /**
   * Keys on a focused tag that hand focus back to the text input.
   * @param {KeyboardEvent} event
   */
  function handleTagKeydown(event) {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    if (!target.matches(".bx--tag__close-icon")) return;

    const buttons = Array.from(
      rootRef?.querySelectorAll(".bx--tag__close-icon:not(:disabled)") ?? [],
    );
    const isLast = buttons[buttons.length - 1] === target;

    if (
      event.key === "Escape" ||
      event.key === "End" ||
      (isLast &&
        (event.key === "ArrowLeft" || event.key === "ArrowRight") &&
        !pointsToTags(event.key))
    ) {
      event.preventDefault();
      ref?.focus();
    }
  }

  /** @param {InputEvent & { currentTarget: HTMLInputElement }} event */
  function handleInput(event) {
    draft = event.currentTarget.value;
    rejectionText = "";
    // An IME's text isn't final until the composition ends, which
    // `handleCompositionEnd` splits.
    if (event.isComposing) return;
    // `handlePaste` let the browser paste as-is; don't split it here.
    if (!addOnPaste && event.inputType === "insertFromPaste") return;
    splitDraft();
  }

  /** @param {CompositionEvent & { currentTarget: HTMLInputElement }} event */
  function handleCompositionEnd(event) {
    draft = event.currentTarget.value;
    splitDraft();
  }

  /** Add the text before the last delimiter as tags. */
  function splitDraft() {
    if (!interactive) return;
    const parts = split(draft);
    if (parts.length < 2) return;
    // Everything before the last delimiter is complete; the rest is still
    // being typed. Rejected text goes back without the delimiter after it,
    // so the next keystroke doesn't split and reject it again.
    const rest = parts.pop() ?? "";
    // Writing the value moves the caret to the end; keep it as far from the
    // end as it was, for a delimiter typed mid-text.
    const fromEnd = draft.length - (ref?.selectionEnd ?? draft.length);
    const rejected = addTags(parts, "delimiter");
    const next = rejected.join(joiner) + rest;
    setDraft(next);
    const caret = Math.max(0, next.length - fromEnd);
    ref?.setSelectionRange(caret, caret);
  }

  /** @param {ClipboardEvent} event */
  function handlePaste(event) {
    if (!addOnPaste || !interactive || !ref) return;
    const text = event.clipboardData?.getData("text") ?? "";
    const pattern = new RegExp(
      `${delimiterPattern.source}|\\r?\\n`,
      delimiterPattern.flags,
    );
    if (!pattern.test(text)) return;

    event.preventDefault();
    const start = ref.selectionStart ?? draft.length;
    const end = ref.selectionEnd ?? draft.length;
    const combined = draft.slice(0, start) + text + draft.slice(end);
    const rejected = addTags(split(combined, pattern), "paste");
    setDraft(rejected.join(joiner));
  }

  function handleFocus() {
    focused = true;
  }

  function handleBlur() {
    focused = false;
    if (addOnBlur && interactive) commitDraft("blur");
  }

  /**
   * Clicking the field's empty space focuses the text input.
   * @param {MouseEvent} event
   */
  function handleFieldClick(event) {
    if (!interactive) return;
    const target = event.target;
    if (
      target === fieldRef ||
      (target instanceof HTMLElement &&
        target.matches(".bx--tag-set, .bx--tag-set__space"))
    ) {
      ref?.focus();
    }
  }

  /**
   * Props for each tag, passed to the `tag` slot. Spreading them onto any
   * tag keeps its close button wired to removal.
   * @param {string} tag
   * @param {boolean} isReadonly
   * @param {boolean} disabled
   * @param {string} title
   */
  function tagSlotProps(tag, isReadonly, disabled, title) {
    return {
      filter: !isReadonly,
      disabled,
      value: tag,
      title,
      maxWidth: "min(13rem, 100%)",
    };
  }

  function handleFormReset() {
    value = initialValue.slice();
    setDraft("");
    rejectionText = "";
  }

  // A consumer class and style go on the root, so a margin moves the whole
  // field. The other rest props go on the input. The class falls back to "",
  // since Svelte 3 and 4 render an unset class as "undefined" on the server.
  $: ({ class: rootClass, style: rootStyle, ...controlProps } = $$restProps);
</script>

<!-- svelte-ignore a11y-no-static-element-interactions -->
<div
  use:fieldsetDisabled={(value) => (inDisabledFieldset = value)}
  bind:this={rootRef}
  class:bx--form-item={true}
  class={rootClass ?? ""}
  style={rootStyle}
  on:keydown={handleTagKeydown}
>
  {#if labelText || $$slots.labelChildren}
    <label
      for={id}
      class:bx--label={true}
      class:bx--visually-hidden={hideLabel}
      class:bx--label--disabled={effectiveDisabled}
    >
      <slot name="labelChildren">{labelText}</slot>
    </label>
  {/if}
  <!-- svelte-ignore a11y-click-events-have-key-events -->
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <div
    bind:this={fieldRef}
    data-invalid={showInvalid || undefined}
    data-warn={showWarn || undefined}
    class:bx--tag-input={true}
    class:bx--tag-input--xs={effectiveSize === "xs"}
    class:bx--tag-input--sm={effectiveSize === "sm"}
    class:bx--tag-input--xl={effectiveSize === "xl"}
    class:bx--tag-input--focused={focused}
    class:bx--tag-input--invalid={showInvalid}
    class:bx--tag-input--disabled={effectiveDisabled}
    class:bx--tag-input--readonly={readonly}
    class:bx--tag-input--status={readonly || showInvalid || showWarn}
    on:click={handleFieldClick}
  >
    {#if readonly}
      <EditOff class="bx--text-input__readonly-icon" />
    {:else if showInvalid}
      <WarningFilled class="bx--text-input__invalid-icon" />
    {:else if showWarn}
      <WarningAltFilled
        class="bx--text-input__invalid-icon bx--text-input__invalid-icon--warning"
      />
    {/if}
    <TagSet
      id="{id}-tags"
      class="bx--tag-input__tags"
      navigation="roving"
      multiline
      size={tagSize}
      on:close:tag={handleTagClose}
    >
      {#if tagPlacement === "inline"}
        <!-- eslint-disable-next-line svelte/no-index-key -- tags are strings and may repeat -->
        {#each value as tag, index (index)}
          {@const props = tagSlotProps(
            tag,
            readonly,
            effectiveDisabled,
            removeTagText,
          )}
          <slot name="tag" {tag} {index} {props}>
            <Tag {...props}>{tag}</Tag>
          </slot>
        {/each}
      {/if}
      <input
        bind:this={ref}
        value={draft}
        use:formReset={handleFormReset}
        use:requiredInvalid={{
          enabled: required,
          custom: true,
          onChange: (missing) => (rejectionText = missing ? requiredText : ""),
        }}
        type="text"
        autocomplete="off"
        aria-invalid={showInvalid ? "true" : undefined}
        aria-errormessage={showInvalid && errorText ? errorId : undefined}
        disabled={effectiveDisabled}
        {id}
        placeholder={readonly && value.length > 0 ? undefined : placeholder}
        {readonly}
        required={required && value.length === 0}
        class:bx--tag-input__input={true}
        {...controlProps}
        aria-describedby={joinDescribedBy(
          interactive && instructionsId,
          resolveStatusDescribedBy({
            showInvalid,
            showWarn,
            invalidText: errorText,
            warnText,
            helperText,
            errorId,
            warnId,
            helperId,
            includeErrorId: false,
          }),
          $$restProps["aria-describedby"],
        )}
        on:input={handleInput}
        on:compositionend={handleCompositionEnd}
        on:keydown={handleInputKeydown}
        on:keydown
        on:paste={handlePaste}
        on:focus={handleFocus}
        on:focus
        on:blur={handleBlur}
        on:blur
      />
    </TagSet>
  </div>
  {#if tagPlacement === "below" && value.length > 0}
    <TagSet
      id="{id}-tags-below"
      class="bx--tag-input__tags--below"
      navigation="roving"
      multiline
      size={tagSize}
      on:close:tag={handleTagClose}
    >
      <!-- eslint-disable-next-line svelte/no-index-key -- tags are strings and may repeat -->
      {#each value as tag, index (index)}
        {@const props = tagSlotProps(
          tag,
          readonly,
          effectiveDisabled,
          removeTagText,
        )}
        <slot name="tag" {tag} {index} {props}>
          <Tag {...props}>{tag}</Tag>
        </slot>
      {/each}
    </TagSet>
  {/if}
  {#if !showInvalid && !showWarn && helperText}
    <div
      id={helperId}
      class:bx--form__helper-text={true}
      class:bx--form__helper-text--disabled={effectiveDisabled}
    >
      {helperText}
    </div>
  {/if}
  {#if showInvalid && errorText}
    <div class:bx--form-requirement={true} id={errorId} role="alert">
      {errorText}
    </div>
  {/if}
  {#if showWarn && warnText}
    <div class:bx--form-requirement={true} id={warnId}>{warnText}</div>
  {/if}
  {#if name}
    <!-- eslint-disable-next-line svelte/no-index-key -- tags are strings and may repeat -->
    {#each value as tag, index (index)}
      <input
        type="hidden"
        {name}
        form={$$restProps.form}
        value={tag}
        disabled={effectiveDisabled}
      />
    {/each}
  {/if}
  <span id={instructionsId} class:bx--visually-hidden={true}
    >{instructionsText}</span
  >
</div>
