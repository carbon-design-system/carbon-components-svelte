<script>
  /**
   * @restProps {span}
   * @event {null} copy
   * @event {{ error: unknown }} copy:error
   * @slot {{}}
   */

  /**
   * Specify the text to copy.
   * Also rendered as the value when the default slot is empty.
   * When unset, the rendered value text is copied at click time.
   * @type {string | undefined}
   */
  export let text = undefined;

  /**
   * Specify how many characters of `text` to show, for an id that is too
   * long, such as the 40 characters of a commit. The value is set in
   * monospace, and all of it is in a tooltip on hover and focus. The default
   * slot replaces the short form.
   * @type {number | undefined}
   */
  export let short = undefined;

  /**
   * Set the `href` to make the value a link.
   * @type {string | undefined}
   */
  export let href = undefined;

  /** Set the title and ARIA label for the copy button */
  export let iconDescription = "Copy to clipboard";

  /** Set the feedback text shown after clicking the button */
  export let feedback = "Copied!";

  /** Set the feedback text shown when copying fails */
  export let errorFeedback = "Failed to copy";

  /** Set the timeout duration (ms) to display feedback text */
  export let feedbackTimeout = COPY_FEEDBACK_TIMEOUT_MS;

  /**
   * Override the default copy behavior (`navigator.clipboard.writeText` with
   * a `document.execCommand("copy")` fallback).
   * @type {(text: string) => void | Promise<void>}
   */
  export let copy = copyText;

  /**
   * Set how the "Copied!" feedback tooltip is rendered.
   * See `CopyButton` for details.
   * @type {boolean | undefined}
   */
  export let portalTooltip = undefined;

  /**
   * Set the tooltip placement in floating-ui form: the side, then `start`
   * or `end` along it, as Popover's `align` takes. Above and below,
   * `start` and `end` name inline sides, so they swap under `dir="rtl"`.
   * When set, takes precedence over `tooltipPosition` and `tooltipAlignment`.
   * @type {"top" | "top-start" | "top-end" | "bottom" | "bottom-start" | "bottom-end" | "left" | "left-start" | "left-end" | "right" | "right-start" | "right-end" | undefined}
   */
  export let tooltipAlign = undefined;

  /**
   * Set the position of the tooltip relative to the button.
   * @deprecated use `tooltipAlign`
   * @type {"top" | "right" | "bottom" | "left"}
   */
  export let tooltipPosition = "bottom";

  /**
   * Set the alignment of the tooltip relative to the button.
   * @deprecated use `tooltipAlign`
   * @type {"start" | "center" | "end"}
   */
  export let tooltipAlignment = "center";

  /**
   * Obtain a reference to the root element.
   * @type {null | HTMLSpanElement}
   * @bindable readonly
   */
  export let ref = null;

  import CopyButton from "../CopyButton/CopyButton.svelte";
  import Link from "../Link/Link.svelte";
  import AnchoredTooltip from "../Portal/AnchoredTooltip.svelte";
  import { splitAriaNaming } from "../utils/aria-naming.js";
  import { COPY_FEEDBACK_TIMEOUT_MS } from "../utils/copy-feedback.js";
  import { copyText } from "../utils/copy-text.js";
  import { useId } from "../utils/id-scope.js";

  // The button describes itself with the value, so each copy button in a
  // list reads as "Copy to clipboard, <value>". An explicit `id` on the
  // root gives the value a stable id, so server and client markup match.
  const generatedId = useId("copy-text");
  $: valueId = $$restProps.id ? `${$$restProps.id}-value` : generatedId;

  /** @type {null | HTMLSpanElement} */
  let valueNode = null;

  $: isId = short !== undefined && text !== undefined && !$$slots.default;
  $: shown = isId ? text?.slice(0, short) : text;
  $: isCut = shown !== text;
  $: fullId = `${valueId}-full`;

  /** @type {null | HTMLAnchorElement} */
  let linkNode = null;
  /** @type {null | HTMLElement} */
  let idNode = null;

  $: ({
    ariaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    rest: wrapperProps,
  } = splitAriaNaming($$restProps));
</script>

<span bind:this={ref} class:bx--copy-text={true} {...wrapperProps}>
  <span bind:this={valueNode} id={valueId} class:bx--copy-text__value={true}
    >{#if href}<Link
        bind:ref={linkNode}
        {href}
        class={isId ? "bx--copy-text__id" : undefined}
        aria-describedby={isCut ? fullId : undefined}
        ><slot>{shown ?? ""}</slot></Link
      >{:else if isId}<svelte:element
        this={"span"}
        bind:this={idNode}
        class:bx--copy-text__id={true}
        class:bx--copy-text__id--cut={isCut}
        tabindex={isCut ? 0 : undefined}
        aria-describedby={isCut ? fullId : undefined}>{shown}</svelte:element
      >{:else}<slot>{text ?? ""}</slot>{/if}</span
  >{#if isCut}<span id={fullId} hidden>{text}</span>{/if}<CopyButton
    kind="ghost"
    size="sm"
    {iconDescription}
    {feedback}
    {errorFeedback}
    {feedbackTimeout}
    {portalTooltip}
    {tooltipAlign}
    {tooltipPosition}
    {tooltipAlignment}
    copy={() => copy(text ?? valueNode?.textContent?.trim() ?? "")}
    aria-label={ariaLabel ?? iconDescription}
    aria-labelledby={ariaLabelledBy}
    aria-describedby={[valueId, ariaDescribedBy].filter(Boolean).join(" ")}
    on:copy
    on:copy:error
  />
</span>
{#if isCut}
  <AnchoredTooltip
    anchor={href ? linkNode : idNode}
    text={text ?? ""}
    align="start"
    dismissOnClick={Boolean(href)}
    contentClass="bx--copy-text__full"
  />
{/if}
