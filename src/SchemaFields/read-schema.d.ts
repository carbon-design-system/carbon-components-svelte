import type { CreateFormOptions } from "../Form/create-form.js";

/** What draws a field. */
export type SchemaFieldKind =
  | "text"
  | "number"
  | "boolean"
  /** One of a list. */
  | "choice"
  /** Any number of a list. */
  | "choices"
  /** A list of texts. */
  | "tags"
  /** A list of objects. */
  | "rows"
  /** An object. */
  | "group"
  /** One value, not drawn. */
  | "const";

/** One field of the schema, as a widget gets it. */
export interface SchemaFieldNode {
  /** The name in the schema, such as `connection.port`. */
  name: string;
  /** The name in the form. `*` stands for the index of a row. */
  path: string;
  kind: SchemaFieldKind;
  /** Its own part of the schema, with its `$ref` and `allOf` in place. */
  schema: Record<string, any>;
  label: string;
  helperText: string;
  required: boolean;
  /** `readOnly` in the schema. */
  readonly: boolean;
  /** `widget` of its `ui`, else the `format` of the schema. */
  widget: string | undefined;
  /** `props` of its `ui`. */
  props: Record<string, any>;
  choices: ReadonlyArray<{ value: string | number; text: string }>;
  /** What one row is called. */
  itemName: string;
  /** How rows are laid out. */
  layout: "stack" | "row";
  children: ReadonlyArray<SchemaFieldNode>;
  /** The name in the values of the group or row it is in. */
  key: string;
  /** What a new row starts with. */
  blank: Record<string, any> | undefined;
}

/** Fields next to each other. Names are those of the schema. */
export interface SchemaFieldRow {
  names: ReadonlyArray<string>;
  /** As `columns` of `FormRow`. */
  columns?: number | ReadonlyArray<number | string>;
}

/** What `readSchema` gives to `SchemaFields`. */
export interface SchemaFieldList {
  title: string;
  description: string;
  nodes: ReadonlyArray<SchemaFieldNode>;
  rows: ReadonlyArray<SchemaFieldRow>;
}

/** The messages. `label` names the row too: "Port in row 2". */
export interface ReadSchemaTexts {
  /** An empty field. */
  requiredText: (label: string) => string;
  /** Nothing chosen. */
  chooseText: (label: string) => string;
  /** A box that must be checked. */
  checkText: (label: string) => string;
  /** A list without rows. */
  addText: (itemName: string) => string;
  /** Too few or too many in a list. Only one of the two is there. */
  countText: (
    label: string,
    min: number | undefined,
    max: number | undefined,
  ) => string;
  /** A number out of its range. */
  rangeText: (
    label: string,
    min: number | undefined,
    max: number | undefined,
  ) => string;
  wholeNumberText: (label: string) => string;
  /** A text that is too short or too long. Only one of the two is there. */
  lengthText: (
    label: string,
    min: number | undefined,
    max: number | undefined,
  ) => string;
  /** A text that doesn't fit its `pattern` or `format`. */
  formatText: (label: string, example: string | undefined) => string;
  /** The same for one text of a list. */
  entryFormatText: (entry: string) => string;
  /** The label of a field in a row. `itemName` is missing in a table row. */
  placeText: (
    label: string,
    number: number,
    itemName: string | undefined,
  ) => string;
}

type FieldTexts = {
  [Name in Exclude<keyof ReadSchemaTexts, "placeText">]?:
    string | ReadSchemaTexts[Name];
};

/** What a schema can't say about a field. */
export interface SchemaFieldUi extends FieldTexts {
  /** Instead of `title`. */
  labelText?: string;
  /** Instead of `description`. */
  helperText?: string;
  /** `password`, `textarea`, `toggle`, or a name in `widgets`. */
  widget?: string;
  /** More props for the component that draws it. */
  props?: Record<string, any>;
}

export interface ReadSchemaOptions extends Partial<ReadSchemaTexts> {
  /**
   * Settings by the names of the schema: `connection.port`, and
   * `tables.*.name` for the field in every row.
   */
  ui?: Record<string, SchemaFieldUi>;
  /** Fields next to each other, in a `FormRow`. */
  rows?: ReadonlyArray<ReadonlyArray<string> | SchemaFieldRow>;
}

/** A keyword that the form doesn't follow. */
export interface UnsupportedKeyword {
  /** The field, or an empty string for the whole schema. */
  name: string;
  keyword: string;
  /**
   * The schema requires the field. When it isn't drawn either, the form
   * can't send what the schema asks for.
   */
  required: boolean;
}

export interface ReadSchemaResult {
  /** For `SchemaFields`. */
  fields: SchemaFieldList;
  /** For `createForm`. */
  options: Required<
    Pick<
      CreateFormOptions<Record<string, any>>,
      "initialValues" | "required" | "rules" | "when"
    >
  >;
  /** The labels by their names in the form, for `SaveBar`. */
  labels: Record<string, string>;
  unsupported: UnsupportedKeyword[];
  /** What to send: the values of the form, as the schema describes them. */
  toData: (values: Record<string, any>) => Record<string, any>;
  /** The values of the form for saved data. */
  toValues: (data: unknown) => Record<string, any>;
  /**
   * Messages of a server, by the names of the schema, for `setErrors`. Pass
   * the values of the form when its kinds have fields of the same name.
   */
  toErrors: (
    errors: Record<string, string>,
    values?: Record<string, any>,
  ) => Record<string, string>;
  /** The name in the form of a field of the schema. */
  pathOf: (name: string, values?: Record<string, any>) => string | undefined;
}

/**
 * Read a JSON Schema into what `createForm` and `SchemaFields` take.
 */
export function readSchema(
  schema: Record<string, any>,
  options?: ReadSchemaOptions,
): ReadSchemaResult;
