export type AddressTranslationId =
  | "address"
  | "country"
  | "fullName"
  | "company"
  | "streetAndNumber"
  | "buildingFloorRoom"
  | "city"
  | "townOrCity"
  | "suburb"
  | "district"
  | "townland"
  | "neighborhood"
  | "state"
  | "province"
  | "prefecture"
  | "county"
  | "department"
  | "emirate"
  | "area"
  | "region"
  | "postalCode"
  | "zipCode"
  | "postcode"
  | "pinCode"
  | "eircode"
  | "cep"
  | "optionalField"
  | "enterField"
  | "enterLike";

export type AddressTranslationParams = {
  /** The label of the field, as it stands in a sentence. */
  field?: string;
  /** The id of that label, for a language where the sentence depends on it. */
  fieldId?: AddressTranslationId;
  /** A postal code of the country. */
  example?: string;
};

export type AddressTranslate = (
  id: AddressTranslationId,
  params: AddressTranslationParams,
) => string | undefined;

export const ADDRESS_TRANSLATIONS: Record<AddressTranslationId, string>;

export function addressText(
  id: AddressTranslationId,
  params: AddressTranslationParams,
  translate?: AddressTranslate,
): string;

export function textInSentence(
  id: AddressTranslationId,
  translate?: AddressTranslate,
): string;
