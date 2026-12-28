export type ConditionOperator =
  "gte" | "lte" | "eq" | "neq" | "in" | "notIn" | "between" | "notBetween";

/**
 * A number, a day such as "2026-12-01", the id of an item, or a list: of ids
 * for `"in"`, of two times such as "22:00" for `"between"`. It is `null`,
 * `""` or an empty list until someone fills it in.
 */
export type ConditionValue =
  string | number | null | ReadonlyArray<string | number>;

export interface Condition {
  /** The `id` of a field */
  field: string;
  operator: ConditionOperator;
  value: ConditionValue;
}

export interface ConditionGroup {
  /** Whether all of the items have to hold, or any one of them */
  match: "all" | "any";
  items: ReadonlyArray<Condition | ConditionGroup>;
}

export interface ConditionItem {
  id: string | number;
  text: string;
  disabled?: boolean | undefined;
}

export interface ConditionFieldBase {
  id: string;
  text: string;
  /** The comparisons to choose from. A new condition has the first one */
  operators?: ReadonlyArray<ConditionOperator> | undefined;
  /** The value of a new condition. Unset, it is empty */
  defaultValue?: ConditionValue | undefined;
}

export interface NumberConditionField extends ConditionFieldBase {
  type: "number";
  /**
   * Text beside the number, such as "days", or a function of the number. A
   * currency symbol stands on the side where the locale puts it
   */
  unit?: string | ((value: number | null) => string) | undefined;
  min?: number | undefined;
  max?: number | undefined;
  step?: number | undefined;
}

export interface DateConditionField extends ConditionFieldBase {
  type: "date";
  /** First day to choose, such as "2026-12-01" */
  min?: string | undefined;
  /** Last day to choose */
  max?: string | undefined;
}

export interface TimeRangeConditionField extends ConditionFieldBase {
  type: "timeRange";
  /** Minutes from one time to the next in the lists. Defaults to 60 */
  step?: number | undefined;
}

export interface SelectConditionField extends ConditionFieldBase {
  /**
   * Several items with the operators `"in"` and `"notIn"`, the default, and
   * one item with `"eq"` and `"neq"`
   */
  type: "select";
  items: ReadonlyArray<string | ConditionItem>;
}

export type ConditionField =
  | NumberConditionField
  | DateConditionField
  | TimeRangeConditionField
  | SelectConditionField;

/** Where a condition stands: `[2, 0]` is the first one of the third item. */
export type ConditionPath = ReadonlyArray<number>;

export type ConditionTranslationId =
  | "conditionMatch"
  | "allOfThese"
  | "anyOfThese"
  | "andGroup"
  | "orGroup"
  | "conditionGroup"
  | "conditionText"
  | "conditionField"
  | "conditionOperator"
  | "conditionValue"
  | "conditionTimeFrom"
  | "conditionTimeTo"
  | "conditionTimeRange"
  | "noConditionValue"
  | "chooseConditionValue"
  | "atLeast"
  | "atMost"
  | "exactly"
  | "isValue"
  | "isNotValue"
  | "onOrAfter"
  | "onOrBefore"
  | "onDay"
  | "between"
  | "notBetween"
  | "removeCondition"
  | "addCondition"
  | "addConditionDescription"
  | "addConditionGroup"
  | "addConditionGroupDescription";

export interface ConditionTranslationParams {
  /** Name of the condition's field */
  field?: string;
  /** Text of the comparison */
  operator?: string;
  /** Text of the value */
  value?: string;
  /** Text of the group's choice, such as "any of these" */
  match?: string;
  from?: string;
  to?: string;
}

export type ConditionTranslate = (
  id: ConditionTranslationId,
  params: ConditionTranslationParams,
) => string;

/** What every line of one builder shares. */
export interface ConditionSettings {
  id: string;
  fields: ReadonlyArray<ConditionField>;
  fieldsById: ReadonlyMap<string, ConditionField>;
  locale: string;
  maxDepth: number;
  disabled: boolean;
  readonly: boolean;
  hasNote: boolean;
  translate: ConditionTranslate;
}

/** A key for each item, in the shape of the value. */
export interface ItemKeys {
  key: number;
  items?: ReadonlyArray<ItemKeys>;
}

/** The fields as written, with each `type` kept as its literal. */
export function defineConditionFields<
  const F extends ReadonlyArray<ConditionField>,
>(fields: F): F;

export function isGroup(
  item: Condition | ConditionGroup,
): item is ConditionGroup;

export function operatorsOf(
  field: ConditionField,
): ReadonlyArray<ConditionOperator>;

/** Whether a value is a list of items to choose several from. */
export function takesSeveral(operator: ConditionOperator): boolean;

export function itemsOf(field: SelectConditionField): ConditionItem[];

export function operatorTextId(
  type: ConditionField["type"] | undefined,
  operator: ConditionOperator,
): ConditionTranslationId | undefined;

/** A condition on a field, with the field's first comparison. */
export function newCondition(field: ConditionField): Condition;

/** The field for a new condition: the first that its group doesn't use yet. */
export function nextField(
  fields: ReadonlyArray<ConditionField>,
  group: ConditionGroup,
): ConditionField | undefined;

/** The value after another comparison, as a list or one item as it needs. */
export function valueForOperator(
  condition: Condition,
  operator: ConditionOperator,
): ConditionValue;

/** The times of a list, "00:00" to "24:00", with `value` among them. */
export function timesOf(step: number, value: string): string[];

export function hasDayPeriod(locale: string): boolean;

export function dateFormatOf(locale: string): string;

export function dateInNumbers(day: string, locale: string): string;

export function timeText(time: string, locale: string): string;

/** The unit of a number, and the side it stands on. */
export function unitOf(
  field: NumberConditionField,
  value: number | null,
  locale: string,
): { text: string; side: "start" | "end"; isCurrency: boolean };

export function joinItems(names: ReadonlyArray<string>, locale: string): string;

/** The value in words, such as "€3,000", or "" while it is empty. */
export function valueText(
  field: ConditionField | undefined,
  condition: Condition,
  locale: string,
  translate: ConditionTranslate,
): string;

type Tree<T> = { items?: ReadonlyArray<T> | undefined };

/** The tree with one item changed. */
export function updateAt<T extends Tree<any>>(
  tree: T,
  path: ConditionPath,
  change: (item: any) => any,
): T;

/** The tree without one item, and without a group that this leaves empty. */
export function removeAt<T extends Tree<any>>(tree: T, path: ConditionPath): T;

/**
 * Keys for the `{#each}` blocks. The value has no ids, and a bound value can
 * come back as a copy, so the keys follow its shape.
 */
export function createItemKeys(): {
  sync: (value: ConditionGroup) => ItemKeys;
  remove: (path: ConditionPath) => void;
};
