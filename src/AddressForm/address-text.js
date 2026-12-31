// @ts-check
// The words of an address, shared by the form and its rules. They are in the
// language of the page, not of the country.

/** @typedef {import("./address-text.js").AddressTranslationId} AddressTranslationId */
/** @typedef {import("./address-text.js").AddressTranslationParams} AddressTranslationParams */
/** @typedef {import("./address-text.js").AddressTranslate} AddressTranslate */

/** @type {Record<AddressTranslationId, string>} */
export const ADDRESS_TRANSLATIONS = {
  address: "Address",
  country: "Country",
  fullName: "Full name",
  company: "Company",
  streetAndNumber: "Street and number",
  buildingFloorRoom: "Building, floor or room",
  city: "City",
  townOrCity: "Town or city",
  suburb: "Suburb",
  district: "District",
  townland: "Townland",
  neighborhood: "Neighborhood",
  state: "State",
  province: "Province",
  prefecture: "Prefecture",
  county: "County",
  department: "Department",
  emirate: "Emirate",
  area: "Area",
  region: "Region",
  postalCode: "Postal code",
  zipCode: "ZIP code",
  postcode: "Postcode",
  pinCode: "PIN code",
  eircode: "Eircode",
  cep: "Postal code (CEP)",
  optionalField: "{field} (optional)",
  enterField: "Enter the {field}.",
  enterLike: "Enter it like {example}.",
};

const PARAM = /\{(\w+)\}/g;
/** "Postal code", but not "ZIP code". */
const CAPITAL = /^[A-Z](?=[a-z])/;

/**
 * @param {AddressTranslationId} id
 * @param {AddressTranslationParams} params
 * @param {AddressTranslate} [translate]
 * @returns {string}
 */
export function addressText(id, params, translate) {
  return (
    translate?.(id, params) ??
    ADDRESS_TRANSLATIONS[id].replace(
      PARAM,
      (_, key) =>
        params[/** @type {keyof AddressTranslationParams} */ (key)] ?? "",
    )
  );
}

/**
 * The label of a field as it stands in a sentence.
 * @param {AddressTranslationId} id
 * @param {AddressTranslate} [translate]
 * @returns {string}
 */
export function textInSentence(id, translate) {
  const label = addressText(id, {}, translate);
  return label === ADDRESS_TRANSLATIONS[id] && id !== "eircode"
    ? label.replace(CAPITAL, (letter) => letter.toLowerCase())
    : label;
}
