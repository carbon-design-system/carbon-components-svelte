<script>
  /**
   * One line of `ConditionBuilder`: field, comparison, value, note.
   * @event {{ path: import("./condition-model.js").ConditionPath; item: Condition }} update
   * @event {{ path: import("./condition-model.js").ConditionPath; element: HTMLElement | null }} remove
   * @slot {{ condition: Condition; path: import("./condition-model.js").ConditionPath }} note
   */

  /**
   * @typedef {import("./condition-model.js").Condition} Condition
   * @typedef {import("./condition-model.js").ConditionOperator} ConditionOperator
   */

  /** @type {Condition} */
  export let condition;

  /** @type {import("./condition-model.js").ConditionPath} */
  export let path;

  /** @type {string} */
  export let id;

  /** @type {import("./condition-model.js").ConditionSettings} */
  export let settings;

  import { createEventDispatcher } from "svelte";
  import Button from "../Button/Button.svelte";
  import DatePickerStandIn from "../DatePicker/DatePickerStandIn.svelte";
  import Dropdown from "../Dropdown/Dropdown.svelte";
  import NumberInput from "../NumberInput/NumberInput.svelte";
  import BuiltinClose from "../icons/Close.svelte";
  import { deepEqual } from "../utils/deep-equal.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { localeDirection } from "../utils/locale-direction.js";
  import {
    dateInNumbers,
    itemsOf,
    newCondition,
    operatorsOf,
    operatorTextId,
    takesSeveral,
    timesOf,
    timeText,
    unitOf,
    valueForOperator,
    valueText,
  } from "./condition-model.js";
  import {
    lazyConditionDate,
    lazyConditionItems,
  } from "./lazy-condition-fields.js";

  const { Close = BuiltinClose } = getIconContext();
  const dispatch = createEventDispatcher();

  /** @type {null | HTMLDivElement} */
  let ref = null;

  $: ({ fields, fieldsById, locale, disabled, readonly, translate } = settings);
  $: field = fieldsById.get(condition.field);
  $: fieldText = field?.text ?? condition.field;
  $: operators = field ? operatorsOf(field) : [];
  $: operatorText = textOfOperator(condition.operator, field, translate);
  $: value = condition.value;
  $: values = Array.isArray(value) ? value : [];
  $: one =
    typeof value === "number" || (typeof value === "string" && value)
      ? value
      : undefined;
  $: text = valueText(field, condition, locale, translate);
  $: number = typeof value === "number" ? value : null;
  $: unit = field?.type === "number" ? unitOf(field, number, locale) : null;
  $: items = field?.type === "select" ? itemsOf(field) : [];

  /**
   * @param {ConditionOperator} operator
   * @param {import("./condition-model.js").ConditionField | undefined} field
   * @param {import("./condition-model.js").ConditionTranslate} translate
   */
  function textOfOperator(operator, field, translate) {
    const textId = operatorTextId(field?.type, operator);
    return textId ? translate(textId, {}) : operator;
  }

  /** @param {Partial<Condition>} changes */
  function update(changes) {
    const item = { ...condition, ...changes };
    if (!deepEqual(item, condition)) dispatch("update", { path, item });
  }

  /** @param {string} fieldId */
  function chooseField(fieldId) {
    const next = fieldsById.get(fieldId);
    if (next && fieldId !== condition.field) update(newCondition(next));
  }

  /** @param {ConditionOperator} operator */
  function chooseOperator(operator) {
    update({ operator, value: valueForOperator(condition, operator) });
  }

  /** @param {ReadonlyArray<string | number>} selectedIds */
  function chooseSeveral(selectedIds) {
    const chosen = new Set(selectedIds);
    const known = new Set(items.map(({ id }) => id));
    update({
      value: [
        ...items.filter(({ id }) => chosen.has(id)).map(({ id }) => id),
        ...values.filter((id) => !known.has(id)),
      ],
    });
  }

  /**
   * @param {number} end - 0 for the first time, 1 for the last
   * @param {string} time
   */
  function chooseTime(end, time) {
    const [from = "", to = ""] = values;
    update({ value: end === 0 ? [time, to] : [from, time] });
  }
</script>

<div
  bind:this={ref}
  role="group"
  aria-label={translate("conditionText", {
    field: fieldText,
    operator: operatorText,
    value: text || translate("noConditionValue", {}),
  })}
  class:bx--condition-builder__condition={true}
  class:bx--condition-builder__condition--note={settings.hasNote}
  class:bx--condition-builder__condition--readonly={readonly}
  class:bx--condition-builder__condition--times={field?.type === "timeRange"}
>
  <div class:bx--condition-builder__cell={true}>
    <Dropdown
      id="{id}-field"
      size="md"
      hideLabel
      labelText={translate("conditionField", {})}
      label={fieldText}
      items={fields}
      selectedId={condition.field}
      {disabled}
      {readonly}
      on:select={({ detail }) => chooseField(detail.selectedId)}
    />
  </div>
  <div class:bx--condition-builder__cell={true}>
    <Dropdown
      id="{id}-operator"
      size="md"
      hideLabel
      labelText={translate("conditionOperator", {})}
      label={operatorText}
      items={operators.map((operator) => ({
        id: operator,
        text: textOfOperator(operator, field, translate),
      }))}
      selectedId={condition.operator}
      {disabled}
      {readonly}
      on:select={({ detail }) => chooseOperator(detail.selectedId)}
    />
  </div>
  <div
    class:bx--condition-builder__cell={true}
    class:bx--condition-builder__cell--value={true}
  >
    {#if field?.type === "number"}
      <!-- An amount reads in the order of its locale. The cell keeps the
        direction of the page, for its border. -->
      <div
        dir={unit?.isCurrency ? localeDirection(locale) : undefined}
        class:bx--condition-builder__number={true}
        class:bx--condition-builder__number--disabled={disabled}
        class:bx--condition-builder__number--readonly={readonly}
      >
        {#if unit?.text && unit.side === "start"}
          <label for="{id}-value" class:bx--condition-builder__unit={true}
            >{unit.text}</label
          >
        {/if}
        <NumberInput
          id="{id}-value"
          size="md"
          hideLabel
          hideSteppers
          allowEmpty
          allowDecimal
          labelText={translate("conditionValue", {})}
          {locale}
          min={field.min}
          max={field.max}
          step={field.step ?? 1}
          value={number}
          {disabled}
          {readonly}
          on:change={({ detail }) =>
            update({ value: typeof detail === "number" ? detail : null })}
        />
        {#if unit?.text && unit.side === "end"}
          <label for="{id}-value" class:bx--condition-builder__unit={true}
            >{unit.text}</label
          >
        {/if}
      </div>
    {:else if field?.type === "date"}
      {#if $lazyConditionDate}
        <svelte:component
          this={$lazyConditionDate}
          {id}
          {field}
          {locale}
          labelText={translate("conditionValue", {})}
          placeholder={translate("chooseConditionValue", {})}
          value={String(value ?? "")}
          {disabled}
          {readonly}
          on:change={({ detail }) => update({ value: detail })}
        />
      {:else}
        <DatePickerStandIn
          fields={[
            {
              value: dateInNumbers(String(value ?? ""), locale),
              placeholder: translate("chooseConditionValue", {}),
            },
          ]}
          {disabled}
          {readonly}
        />
      {/if}
    {:else if field?.type === "timeRange"}
      {#each [0, 1] as end (end)}
        <Dropdown
          id="{id}-{end === 0 ? 'from' : 'to'}"
          size="md"
          hideLabel
          labelText={translate(
            end === 0 ? "conditionTimeFrom" : "conditionTimeTo",
            {},
          )}
          label={translate("chooseConditionValue", {})}
          items={timesOf(field.step ?? 60, String(values[end] ?? "")).map(
            (time) => ({ id: time, text: timeText(time, locale) }),
          )}
          selectedId={values[end] || undefined}
          {disabled}
          {readonly}
          on:select={({ detail }) => chooseTime(end, detail.selectedId)}
        />
      {/each}
    {:else if field?.type === "select" && takesSeveral(condition.operator)}
      {#if $lazyConditionItems}
        <svelte:component
          this={$lazyConditionItems}
          id="{id}-value"
          size="md"
          hideLabel
          labelText={translate("conditionValue", {})}
          label={text || translate("chooseConditionValue", {})}
          {items}
          sortItem={false}
          selectionFeedback="fixed"
          selectedIds={[...values]}
          {disabled}
          {readonly}
          on:select={({ detail }) => chooseSeveral(detail.selectedIds)}
        />
      {:else}
        <Dropdown
          inert
          size="md"
          hideLabel
          labelText={translate("conditionValue", {})}
          label={text || translate("chooseConditionValue", {})}
          items={[]}
          {disabled}
          {readonly}
        />
      {/if}
    {:else if field?.type === "select"}
      <Dropdown
        id="{id}-value"
        size="md"
        hideLabel
        labelText={translate("conditionValue", {})}
        label={text || translate("chooseConditionValue", {})}
        {items}
        selectedId={one}
        {disabled}
        {readonly}
        on:select={({ detail }) => update({ value: detail.selectedId })}
      />
    {:else}
      <span class:bx--condition-builder__text={true}>{text}</span>
    {/if}
  </div>
  {#if settings.hasNote}
    <div class:bx--condition-builder__note={true}>
      <slot name="note" {condition} {path} />
    </div>
  {/if}
  {#if !readonly}
    <div class:bx--condition-builder__remove={true}>
      <Button
        kind="ghost"
        size="field"
        icon={Close}
        iconDescription={translate("removeCondition", { field: fieldText })}
        tooltipPosition="left"
        {disabled}
        on:click={() => dispatch("remove", { path, element: ref })}
      />
    </div>
  {/if}
</div>
