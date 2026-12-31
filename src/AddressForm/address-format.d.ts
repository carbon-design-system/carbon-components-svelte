import type { FormRule } from "../Form/create-form.js";
import type { AddressTranslate, AddressTranslationId } from "./address-text.js";

/** An address. It has only the fields that its country has. */
export interface AddressValue {
  /** The ISO 3166-1 code, such as `"GB"`. */
  country?: string;
  /** The street, and the building, floor or room. Always a list. */
  lines?: string[];
  /** The city, town or suburb. */
  locality?: string;
  /**
   * The code of the region where the country has a list of them, such as
   * `"CA"` for California, else the text as typed.
   */
  region?: string;
  postalCode?: string;
  /** The district or neighborhood in the city. */
  dependentLocality?: string;
  /** The person. The form asks for it with `include`. */
  name?: string;
  /** The company. The form asks for it with `include`. */
  organization?: string;
}

export type AddressField = Exclude<keyof AddressValue, "country">;

/** The messages to show, by the name of the field in the value. */
export type AddressErrors = Partial<Record<keyof AddressValue, string>>;

export interface AddressTextOptions {
  /** The fields that the form asks for as well. A name is then needed. */
  include?: ReadonlyArray<"name" | "organization">;
  /** Translates the messages. Return nothing to keep the English text. */
  translateWithId?: AddressTranslate;
}

export interface AddressRegion {
  value: string;
  text: string;
}

export interface CountryFormat {
  /** Each line of a written address: its fields, and the text between them. */
  lines: ReadonlyArray<
    ReadonlyArray<{ field: AddressField } | { text: string }>
  >;
  fields: ReadonlySet<AddressField>;
  required: ReadonlySet<AddressField>;
  /** The label of each field. */
  labels: Record<AddressField, AddressTranslationId>;
  postalPattern: RegExp | null;
  postalExample: string;
  /** Where the separator of a postal code goes, and what it is. */
  separator?: [number, string];
  regions: ReadonlyArray<AddressRegion> | null;
}

export interface AddressLayoutItem {
  /** What follows the form's id in the id of the field. */
  key: string;
  field: AddressField;
  /** The street line. */
  index: number;
  /** The place in the 12 columns, as `grid-column` takes it. */
  column: string;
  /** The same where the form is under 40rem wide. */
  narrowColumn: string;
}

export function getCountryFormat(country: string | undefined): CountryFormat;

export function normalizePostalCode(
  country: string | undefined,
  text: string,
): string;

export function findRegion(
  country: string | undefined,
  text: string | undefined,
): string | undefined;

/**
 * The value in another country. What it has no field for goes to `kept`,
 * and what was kept from the last time in that country comes back.
 */
export function switchCountry(
  value: AddressValue,
  country: string,
  kept: Map<string, AddressValue>,
): AddressValue;

/** The names of the fields that differ. An unset field and an empty one don't. */
export function changedFields(
  a: AddressValue,
  b: AddressValue,
): Array<keyof AddressValue>;

export function countryOptions(
  country: string,
  locale: string,
  countries?: ReadonlyArray<string>,
): AddressRegion[];

export function layoutFields(
  country: string | undefined,
  options: {
    include?: ReadonlyArray<"name" | "organization">;
    /** Fields that touch fill their line. */
    fluid?: boolean;
    /** Street lines that the value has. The form has two at least. */
    lineCount?: number;
  },
): AddressLayoutItem[];

/**
 * Check an address by the rules of its country. Returns the messages of the
 * fields that are wrong, as the `errors` of an `AddressForm` takes them.
 */
export function validateAddress(
  value: AddressValue | null | undefined,
  options?: AddressTextOptions,
): AddressErrors;

/**
 * The rules of an address for `createForm`: one for each field, by its path
 * in the values. In a component, the messages follow `setTranslateContext`.
 * @example
 * createForm({
 *   initialValues: { address: { country: "DE" } },
 *   rules: addressRules("address"),
 * });
 */
export function addressRules<Path extends string>(
  path: Path,
  options?: AddressTextOptions,
): Record<`${Path}.${keyof AddressValue}`, FormRule<any, any>>;

/**
 * The lines of an address, in the order and with the punctuation of its
 * country, and the country's name in `locale` last.
 */
export function formatAddress(
  value: AddressValue | null | undefined,
  options?: { locale?: string },
): string[];
