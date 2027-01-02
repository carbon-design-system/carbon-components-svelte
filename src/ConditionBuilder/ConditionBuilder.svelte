<script>
  /**
   * @event {{ value: ConditionGroup }} change - The conditions after each edit
   * @slot {{}} labelChildren
   * @slot {{}} noteHeader - Heading over the notes. It isn't shown where the lines take two rows
   * @slot {{ condition: import("./condition-model.js").Condition; path: ReadonlyArray<number> }} note - Text at the end of a condition's line. `path` says where the condition stands: `[2, 0]` is the first one in the third item
   * @restProps {div}
   */

  /**
   * @typedef {import("./condition-model.js").ConditionGroup} ConditionGroup
   * @typedef {import("./condition-model.js").ConditionField} ConditionField
   * @typedef {import("./condition-model.js").ConditionTranslationId} ConditionTranslationId
   * @typedef {import("./condition-model.js").ConditionTranslationParams} ConditionTranslationParams
   */

  /**
   * Specify what conditions can ask about. The `type` of a field decides its
   * comparisons and its input.
   * @type {ReadonlyArray<ConditionField>}
   */
  export let fields = [];

  /**
   * Specify the conditions: a group with `match` and `items`, which are
   * conditions or groups. It is plain JSON, and the component never evaluates
   * it.
   * @type {ConditionGroup}
   * @bindable writable
   */
  export let value = { match: "all", items: [] };

  /** Specify the label, which the choice of the outer group follows */
  export let labelText = "";

  /** Set to `true` to visually hide the label */
  export let hideLabel = false;

  /**
   * Specify how many levels of groups people can make. `1` has no groups in
   * the outer one. Deeper groups in `value` are still shown.
   */
  export let maxDepth = 2;

  /**
   * Specify the width of the `note` slot where a condition takes one line.
   * A number is pixels; a string is any CSS length.
   * @type {number | string}
   */
  export let noteWidth = "9rem";

  /** Set to `true` to disable every control */
  export let disabled = false;

  /** Set to `true` to show the conditions without a way to change them */
  export let readonly = false;

  /**
   * Specify a BCP 47 locale for numbers, dates, times and lists.
   * American English when unset.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /** Default translation ids */
  export const translationIds = /** @type {const} */ ({
    conditionMatch: "conditionMatch",
    allOfThese: "allOfThese",
    anyOfThese: "anyOfThese",
    andGroup: "andGroup",
    orGroup: "orGroup",
    conditionGroup: "conditionGroup",
    conditionText: "conditionText",
    conditionField: "conditionField",
    conditionOperator: "conditionOperator",
    conditionValue: "conditionValue",
    conditionTimeFrom: "conditionTimeFrom",
    conditionTimeTo: "conditionTimeTo",
    conditionTimeRange: "conditionTimeRange",
    noConditionValue: "noConditionValue",
    chooseConditionValue: "chooseConditionValue",
    atLeast: "atLeast",
    atMost: "atMost",
    exactly: "exactly",
    isValue: "isValue",
    isNotValue: "isNotValue",
    onOrAfter: "onOrAfter",
    onOrBefore: "onOrBefore",
    onDay: "onDay",
    between: "between",
    notBetween: "notBetween",
    removeCondition: "removeCondition",
    addCondition: "addCondition",
    addConditionDescription: "addConditionDescription",
    addConditionGroup: "addConditionGroup",
    addConditionGroupDescription: "addConditionGroupDescription",
  });

  /**
   * Override the texts. Unset, it uses `setTranslateContext`, which receives
   * the same id and `params`, then English.
   * @type {(id: ConditionTranslationId, params: ConditionTranslationParams) => string}
   */
  export let translateWithId = function translateWithId(id, params) {
    return (
      translate?.(id, params) ??
      defaultTranslations[id].replace(
        /\{(\w+)\}/g,
        (_, key) =>
          params[/** @type {keyof ConditionTranslationParams} */ (key)] ?? "",
      )
    );
  };

  /** Set an id for the outer element */
  export let id = useId("condition-builder");

  /**
   * Obtain a reference to the outer element.
   * @type {null | HTMLDivElement}
   * @bindable readonly
   */
  export let ref = null;

  import { createEventDispatcher, setContext, tick } from "svelte";
  import { FORM_CONTEXT_KEY } from "../constants/context-keys.js";
  import { toCssLength } from "../utils/css-length.js";
  import { captureFocusTarget } from "../utils/focus-handoff.js";
  import { focusQuietly } from "../utils/focus.js";
  import { createIdScope, useId } from "../utils/id-scope.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { getTranslateContext } from "../utils/translate-context.js";
  import ConditionBuilderGroup from "./ConditionBuilderGroup.svelte";
  import ConditionBuilderMatch from "./ConditionBuilderMatch.svelte";
  import {
    createItemKeys,
    hasDayPeriod,
    newCondition,
    nextField,
    operatorsOf,
    removeAt,
    takesSeveral,
    updateAt,
  } from "./condition-model.js";
  import {
    lazyConditionDate,
    lazyConditionItems,
  } from "./lazy-condition-fields.js";

  const localeContext = getLocaleContext();

  const LINE = ".bx--condition-builder__condition";
  const REMOVE = ".bx--condition-builder__remove button";
  const ADD = ".bx--condition-builder__add";

  const dispatch = createEventDispatcher();
  const translate = getTranslateContext();
  const itemKeys = createItemKeys();

  createIdScope(id);

  // The fields are the cells of a line, which a FluidForm would make taller
  // and give a visible label.
  setContext(FORM_CONTEXT_KEY, { isFluid: false });

  /** @type {Record<ConditionTranslationId, string>} */
  const defaultTranslations = {
    [translationIds.conditionMatch]: "Conditions that have to hold",
    [translationIds.allOfThese]: "all of these",
    [translationIds.anyOfThese]: "any of these",
    [translationIds.andGroup]: "and",
    [translationIds.orGroup]: "or",
    [translationIds.conditionGroup]: "Group, {match}",
    [translationIds.conditionText]: "{field} {operator} {value}",
    [translationIds.conditionField]: "Field",
    [translationIds.conditionOperator]: "Comparison",
    [translationIds.conditionValue]: "Value",
    [translationIds.conditionTimeFrom]: "From",
    [translationIds.conditionTimeTo]: "To",
    [translationIds.conditionTimeRange]: "{from} and {to}",
    [translationIds.noConditionValue]: "(no value)",
    [translationIds.chooseConditionValue]: "Choose",
    [translationIds.atLeast]: "at least",
    [translationIds.atMost]: "at most",
    [translationIds.exactly]: "exactly",
    [translationIds.isValue]: "is",
    [translationIds.isNotValue]: "isn't",
    [translationIds.onOrAfter]: "on or after",
    [translationIds.onOrBefore]: "on or before",
    [translationIds.onDay]: "on",
    [translationIds.between]: "between",
    [translationIds.notBetween]: "not between",
    [translationIds.removeCondition]: "Remove {field}",
    [translationIds.addCondition]: "Condition",
    [translationIds.addConditionDescription]: "Add condition",
    [translationIds.addConditionGroup]: "Group",
    [translationIds.addConditionGroupDescription]: "Add group",
  };

  $: keys = itemKeys.sync(value);
  // Each edit tries a failed load again.
  $: if (value) loadFields(fields);
  $: effectiveLocale = locale ?? $localeContext.locale ?? "en-US";
  $: hasLongTimes =
    fields.some(({ type }) => type === "timeRange") &&
    hasDayPeriod(effectiveLocale);
  $: settings = {
    id,
    fields,
    fieldsById: new Map(fields.map((field) => [field.id, field])),
    locale: effectiveLocale,
    maxDepth,
    disabled,
    readonly,
    hasNote: $$slots.note,
    translate: translateWithId,
  };

  /** @param {ReadonlyArray<ConditionField>} fields */
  function loadFields(fields) {
    for (const field of fields) {
      if (field.type === "date") lazyConditionDate.load();
      else if (operatorsOf(field).some(takesSeveral)) lazyConditionItems.load();
    }
  }

  /** @param {ConditionGroup} next */
  function commit(next) {
    value = next;
    dispatch("change", { value });
  }

  /**
   * @param {ReadonlyArray<number>} path
   * @param {"all" | "any"} match
   */
  function setMatch(path, match) {
    commit(updateAt(value, path, (group) => ({ ...group, match })));
  }

  /** @param {CustomEvent<{ path: ReadonlyArray<number>; kind: "condition" | "group"; event: MouseEvent; element: HTMLElement | null }>} event */
  async function add({ detail: { path, kind, event, element } }) {
    let added = false;
    const next = updateAt(
      value,
      path,
      (/** @type {ConditionGroup} */ group) => {
        const field = nextField(fields, group);
        if (!field) return group;
        added = true;
        const condition = newCondition(field);
        const item =
          kind === "group"
            ? {
                match: group.match === "any" ? "all" : "any",
                items: [condition],
              }
            : condition;
        return { ...group, items: [...group.items, item] };
      },
    );
    if (!added) return;
    commit(next);
    // A click from the keyboard has no detail. The new line stands before the
    // button, so Tab wouldn't get there.
    if (event.detail !== 0) return;
    await tick();
    const lines = element?.querySelectorAll(LINE);
    const field = lines?.[lines.length - 1]?.querySelector("button");
    if (field) focusQuietly(field);
  }

  /** @param {CustomEvent<{ path: ReadonlyArray<number>; element: HTMLElement | null }>} event */
  function remove({ detail: { path, element } }) {
    // A group goes with its last condition.
    let leaving = element;
    let depth = path.length;
    while (leaving && depth > 1 && !hasSiblings(path.slice(0, depth - 1))) {
      leaving = leaving.parentElement;
      depth -= 1;
    }
    const parent = leaving?.parentElement;
    const restore = captureFocusTarget(leaving, {
      siblings: () => (leaving ? [leaving, ...linesAfter(leaving)] : []),
      target: REMOVE,
      fallback: () =>
        parent?.querySelector(
          `:scope > .bx--condition-builder__actions ${ADD}`,
        ),
    });
    itemKeys.remove(path);
    commit(removeAt(value, path));
    restore();
  }

  /** @param {ReadonlyArray<number>} path */
  function hasSiblings(path) {
    /** @type {ConditionGroup} */
    let group = value;
    for (const index of path) {
      group = /** @type {ConditionGroup} */ (group.items[index]);
    }
    return group.items.length > 1;
  }

  /** @param {HTMLElement} element */
  function linesAfter(element) {
    const lines = [];
    let next = element.nextElementSibling;
    while (next && !next.matches(".bx--condition-builder__actions")) {
      lines.push(next);
      next = next.nextElementSibling;
    }
    return lines;
  }
</script>

<div
  bind:this={ref}
  {id}
  role="group"
  aria-labelledby={labelText || $$slots.labelChildren
    ? `${id}-label`
    : undefined}
  {...$$restProps}
  class:bx--condition-builder={true}
  class:bx--condition-builder--note={$$slots.note}
  class:bx--condition-builder--day-period={hasLongTimes}
  style:--ccs-condition-builder-note={toCssLength(noteWidth)}
>
  <div class:bx--condition-builder__header={true}>
    {#if labelText || $$slots.labelChildren}
      <span
        id="{id}-label"
        class:bx--condition-builder__label={true}
        class:bx--visually-hidden={hideLabel}
        ><slot name="labelChildren">{labelText}</slot></span
      >
    {/if}
    <ConditionBuilderMatch
      id="{id}-match"
      match={value.match}
      {settings}
      on:change={({ detail }) => setMatch([], detail.match)}
    />
    {#if $$slots.noteHeader}
      <div
        class:bx--condition-builder__note-header={true}
        class:bx--condition-builder__note-header--readonly={readonly}
      >
        <slot name="noteHeader" />
      </div>
    {/if}
  </div>
  <ConditionBuilderGroup
    group={value}
    {keys}
    {settings}
    on:update={({ detail }) =>
      commit(updateAt(value, detail.path, () => detail.item))}
    on:match={({ detail }) => setMatch(detail.path, detail.match)}
    on:add={add}
    on:remove={remove}
  >
    <svelte:fragment slot="note" let:condition let:path>
      <slot name="note" {condition} {path} />
    </svelte:fragment>
  </ConditionBuilderGroup>
</div>
