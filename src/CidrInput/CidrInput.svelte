<script>
  /**
   * @typedef {object} CidrInputBlock
   * @property {string | number} [id] Identifies the block in your data.
   * @property {string} value The block, such as `"10.0.0.0/24"`.
   * @property {string} [label] Names the block in the overlap message, such as `"Production"`.
   * @typedef {object} CidrInputRange
   * @property {4 | 6} version
   * @property {string} cidr The block written canonically, such as `"10.240.0.0/24"` or `"2001:db8::/32"`.
   * @property {number} prefix
   * @property {string} first The first address, such as `"10.240.0.0"`.
   * @property {string} last The last address, such as `"10.240.0.255"`.
   * @property {bigint} count The number of addresses in the block.
   * @typedef {{ code: "format" } | { code: "host-bits"; suggestion: string } | { code: "outside"; within: string } | { code: "overlap"; block: CidrInputBlock }} CidrInputIssue
   * @event {{ value: string; valid: boolean; range: CidrInputRange | null; issue: CidrInputIssue | null }} input - Dispatched on every edit.
   * @event {{ value: string; valid: boolean; range: CidrInputRange | null; issue: CidrInputIssue | null }} change - Dispatched when the user commits an edit, such as by leaving the field.
   * @slot {{}} labelChildren
   * @restProps {input}
   */

  /**
   * Specify the block, such as `"10.240.0.0/24"`.
   * The value is what is typed, valid or not. Check `valid`, or the
   * `range` in the `change` event, before using it.
   * @bindable writable
   */
  export let value = "";

  /**
   * Set which address versions to accept.
   * @type {"ipv4" | "ipv6" | "any"}
   */
  export let family = "ipv4";

  /**
   * Specify a block the value must fit inside, such as a VPC's
   * `"10.0.0.0/16"`. A value that is not a block is ignored.
   * @type {string | undefined}
   */
  export let within = undefined;

  /**
   * Specify blocks the value must not overlap, such as the subnets already
   * in use. Give an item a `label` to name it in the message.
   * Values that are not blocks are ignored.
   * @type {ReadonlyArray<string | CidrInputBlock>}
   */
  export let avoid = [];

  /**
   * Whether the value is a block of an accepted `family`, with no host bits
   * set, inside `within` and clear of `avoid`. An empty value is valid
   * unless `required` is set. Ignores the `invalid` prop.
   * @bindable readonly
   */
  export let valid = true;

  /**
   * Specify a BCP 47 locale for the address count in the helper text.
   * Defaults to the runtime locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /** Specify the label text */
  export let labelText = "";

  /** Set to `true` to visually hide the label text */
  export let hideLabel = false;

  /**
   * Specify the helper text.
   * While the value is a block, the helper row shows its range instead;
   * see `rangeText`.
   */
  export let helperText = "";

  /**
   * Set the size of the input.
   * Inherits the parent `Form` size when unset.
   * Also accepts Carbon v11's `"md"` and `"lg"` (`"xl"`).
   * @type {"xs" | "sm" | "md" | "lg" | "xl" | undefined}
   */
  export let size = undefined;

  /**
   * Set to `true` to use the fluid variant.
   * Inherited from the parent `FluidForm` context.
   * The fluid variant shows no helper text, so no range.
   */
  export let fluid = false;

  /** Set to `true` to disable the input */
  export let disabled = false;

  /** Set to `true` to use the read-only variant */
  export let readonly = false;

  /**
   * Set to `true` to mark the field as required. A wrapping `<form>` blocks
   * submission while it is empty, and while it holds a value that is not
   * valid.
   */
  export let required = false;

  /** Specify the invalid state text shown when a required field is empty */
  export let requiredInvalidText = "Enter a value";

  /**
   * Set to `true` to indicate an invalid state for a problem the component
   * cannot see, such as a block the server rejected. Takes precedence over
   * the component's own checks.
   */
  export let invalid = false;

  /** Specify the invalid state text, shown with `invalid` */
  export let invalidText = "";

  /** Set to `true` to indicate a warning state */
  export let warn = false;

  /** Specify the warning state text */
  export let warnText = "";

  /**
   * Override the message for text that is not a block of the accepted
   * `family`.
   * @type {(family: "ipv4" | "ipv6" | "any") => string}
   */
  export let formatInvalidText = function formatInvalidText(family) {
    if (family === "ipv6") {
      return `Enter a CIDR block, such as ${isolateLtr("2001:db8::/32")}.`;
    }
    if (family === "any") {
      return `Enter an IPv4 or IPv6 CIDR block, such as ${isolateLtr("10.0.0.0/16")}.`;
    }
    return `Enter a CIDR block, such as ${isolateLtr("10.0.0.0/16")}.`;
  };

  /**
   * Override the message for a block with host bits set, such as
   * `10.240.0.5/24`. Receives the block's network, such as `10.240.0.0/24`.
   * Addresses arrive wrapped in Unicode isolates, so they read left to right
   * in a right-to-left language.
   * @type {(suggestion: string) => string}
   */
  export let hostBitsInvalidText = function hostBitsInvalidText(suggestion) {
    return `Host bits are set. Did you mean ${suggestion}?`;
  };

  /**
   * Override the message for a block that does not fit inside `within`.
   * Receives `within`, written canonically and isolated.
   * @type {(within: string) => string}
   */
  export let outsideInvalidText = function outsideInvalidText(within) {
    return `Enter a block inside ${within}.`;
  };

  /**
   * Override the message for a block that overlaps one in `avoid`.
   * Receives that block, written canonically and isolated, and its `label`.
   * @type {(value: string, label: string | undefined) => string}
   */
  export let overlapInvalidText = function overlapInvalidText(value, label) {
    return label
      ? `Overlaps ${label} (${value}). Enter a block outside it.`
      : `Overlaps ${value}. Enter a block outside it.`;
  };

  /**
   * Override the helper text shown while the value is a block. Receives the
   * first and last addresses, isolated, the address count and `locale`.
   * Return an empty string to show `helperText` instead.
   * @type {(first: string, last: string, count: bigint, locale?: string) => string}
   */
  export let rangeText = function rangeText(first, last, count, locale) {
    const formatted = getNumberFormatter(locale).format(count);
    const unit = count === BigInt(1) ? "address" : "addresses";
    return `${first} – ${last} · ${formatted} ${unit}`;
  };

  /** Set an id for the input element */
  export let id = useId("cidr-input");

  /**
   * Obtain a reference to the input HTML element.
   * @bindable readonly
   * @type {null | HTMLInputElement}
   */
  export let ref = null;

  import { createEventDispatcher, onMount } from "svelte";
  import TextInput from "../TextInput/TextInput.svelte";
  import {
    checkCidr,
    formatAddress,
    formatCidr,
    isolateLtr,
    parseCidr,
  } from "../utils/cidr.js";
  import { holdDuringPress } from "../utils/hold-during-press.js";
  import { useId } from "../utils/id-scope.js";
  import { getNumberFormatter } from "../utils/intl-formatter-cache.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { requiredInvalid } from "../utils/required-invalid.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();

  /**
   * @param {ReadonlyArray<string | CidrInputBlock>} items
   * @returns {{ item: CidrInputBlock; block: import("../utils/cidr.js").ParsedCidr | null }[]}
   */
  function readAvoid(items) {
    return (Array.isArray(items) ? items : []).map((entry) => {
      const item = typeof entry === "string" ? { value: entry } : entry;
      return { item, block: parseCidr(item?.value ?? "") };
    });
  }

  $: withinBlock = within ? parseCidr(within) : null;
  $: avoidEntries = readAvoid(avoid);
  $: rules = {
    family,
    within: withinBlock,
    avoid: avoidEntries.map((entry) => entry.block),
  };
  // What decides the check, compared as text: a parent that hands over a
  // new but equal `avoid` array does not count as a change.
  $: rulesKey = [
    family,
    withinBlock ? formatCidr(withinBlock) : "",
    ...rules.avoid.map((block) => (block ? formatCidr(block) : "")),
  ].join(" ");
  $: result = checkCidr(value ?? "", rules);
  $: syncValid(!result.issue && (!required || !!result.block));

  /** @param {boolean} next */
  function syncValid(next) {
    if (valid !== next) valid = next;
  }

  // The issue on screen. A value is judged when the person leaves the field
  // after changing it, or submits: a new issue waits for `change`, a fix
  // clears it at once. An issue stays as first shown while typing, so its
  // alert is not read again on every key.
  /** @type {import("../utils/cidr.js").CidrIssue | null} */
  let shown = null;
  /** @type {string | null} */
  let known = null;
  let knownRules = "";

  $: syncExternal(value ?? "", rulesKey, result.issue);

  /**
   * A value or rule from outside: show what is wrong with it now. Typing
   * can reach here before the field's `input` event does (Svelte 5 flushes
   * the bound value first), so a value the field already holds is the
   * person's own: it only clears a fixed issue. A value set from outside
   * is not in the field yet when this runs.
   * @param {string} next
   * @param {string} key
   * @param {import("../utils/cidr.js").CidrIssue | null} issue
   */
  function syncExternal(next, key, issue) {
    if (next === known && key === knownRules) return;
    const typed = key === knownRules && ref?.value === next;
    known = next;
    knownRules = key;
    if (!typed) shown = issue;
    else if (!issue) shown = null;
  }

  /**
   * @param {import("../utils/cidr.js").ParsedCidr | null} block
   * @returns {CidrInputRange | null}
   */
  function toRange(block) {
    if (!block) return null;
    return {
      version: block.version,
      cidr: formatCidr(block),
      prefix: block.prefix,
      first: formatAddress(block.version, block.network),
      last: formatAddress(block.version, block.last),
      count: block.size,
    };
  }

  /**
   * @param {import("../utils/cidr.js").CidrIssue | null} issue
   * @param {typeof avoidEntries} entries
   * @returns {CidrInputIssue | null}
   */
  function toIssue(issue, entries) {
    if (issue?.code !== "overlap") return issue;
    return { code: "overlap", block: entries[issue.index].item };
  }

  /**
   * @param {"input" | "change"} type
   * @param {string} next
   */
  function report(type, next) {
    const fresh = checkCidr(next, rules);
    dispatch(type, {
      value: next,
      valid: !fresh.issue && (!required || !!fresh.block),
      range: toRange(fresh.block),
      issue: toIssue(fresh.issue, avoidEntries),
    });
    return fresh;
  }

  /** @param {CustomEvent<null | number | string>} event */
  function handleInput(event) {
    const next = String(event.detail ?? "");
    known = next;
    const fresh = report("input", next);
    if (!fresh.issue) shown = null;
  }

  /** @param {CustomEvent<null | number | string>} event */
  function handleChange(event) {
    const next = String(event.detail ?? "");
    known = next;
    shown = report("change", next).issue;
  }

  /**
   * @param {import("../utils/cidr.js").CidrIssue | null} issue
   * @param {typeof avoidEntries} entries
   * @param {{ family: "ipv4" | "ipv6" | "any"; formatInvalidText: typeof formatInvalidText; hostBitsInvalidText: typeof hostBitsInvalidText; outsideInvalidText: typeof outsideInvalidText; overlapInvalidText: typeof overlapInvalidText }} texts
   * @returns {string}
   */
  function describe(issue, entries, texts) {
    if (!issue) return "";
    if (issue.code === "format") return texts.formatInvalidText(texts.family);
    if (issue.code === "host-bits") {
      return texts.hostBitsInvalidText(isolateLtr(issue.suggestion));
    }
    if (issue.code === "outside") {
      return texts.outsideInvalidText(isolateLtr(issue.within));
    }
    const entry = entries[issue.index];
    if (!entry) return "";
    const { item, block } = entry;
    return texts.overlapInvalidText(
      isolateLtr(block ? formatCidr(block) : item.value),
      item.label || undefined,
    );
  }

  $: texts = {
    family,
    formatInvalidText,
    hostBitsInvalidText,
    outsideInvalidText,
    overlapInvalidText,
  };
  let held = false;
  /** @type {import("../utils/cidr.js").CidrIssue | null} */
  let displayed = shown;
  $: if (!held) displayed = shown;
  $: shownText = describe(displayed, avoidEntries, texts);
  // A form submit is blocked while the value is not valid, and the
  // `invalid` event that follows shows the issue.
  $: ref?.setCustomValidity(describe(result.issue, avoidEntries, texts));

  $: range = toRange(result.block);
  $: effectiveLocale = locale ?? $localeContext.locale;
  $: shownHelperText =
    (range &&
      rangeText(
        isolateLtr(range.first),
        isolateLtr(range.last),
        range.count,
        effectiveLocale,
      )) ||
    helperText;

  $: ({ class: rootClass, ...controlProps } = $$restProps);
  $: fieldProps = {
    ...controlProps,
    class: ["bx--cidr-input", rootClass].filter(Boolean).join(" "),
    id,
    labelText,
    hideLabel,
    helperText: shownHelperText,
    size,
    fluid,
    disabled,
    readonly,
    required,
    requiredInvalidText,
    invalid: invalid || !!displayed,
    invalidText: invalid ? invalidText : shownText,
    warn,
    warnText,
  };

  onMount(() => {
    if (!ref) return;
    const action = requiredInvalid(ref, {
      custom: true,
      onChange: (blocked) => {
        shown = blocked ? result.issue : null;
      },
    });
    const hold = holdDuringPress(ref, (isHeld) => (held = isHeld));
    return () => {
      action.destroy();
      hold.destroy();
    };
  });
</script>

<!-- A slot cannot sit inside an `{#if}`, so each branch renders the field
     whole. A label slot that is always present would add an empty label. -->
{#if $$slots.labelChildren}
  <TextInput
    autocomplete="off"
    autocapitalize="off"
    spellcheck="false"
    {...fieldProps}
    bind:ref
    bind:value
    on:input={handleInput}
    on:change={handleChange}
    on:focus
    on:blur
    on:keydown
    on:keyup
    on:paste
  >
    <svelte:fragment slot="labelChildren">
      <slot name="labelChildren" />
    </svelte:fragment>
  </TextInput>
{:else}
  <TextInput
    autocomplete="off"
    autocapitalize="off"
    spellcheck="false"
    {...fieldProps}
    bind:ref
    bind:value
    on:input={handleInput}
    on:change={handleChange}
    on:focus
    on:blur
    on:keydown
    on:keyup
    on:paste
  />
{/if}
