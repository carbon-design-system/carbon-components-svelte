<script>
  /**
   * @restProps {div}
   * @event {AddressValue} change The address, after a field changed or people chose a country.
   */

  /** @typedef {import("./address-format.js").AddressErrors} AddressErrors */
  /** @typedef {import("./address-format.js").AddressLayoutItem} AddressLayoutItem */
  /** @typedef {import("./address-format.js").AddressValue} AddressValue */
  /** @typedef {import("./address-text.js").AddressTranslationId} AddressTranslationId */
  /** @typedef {import("./address-text.js").AddressTranslationParams} AddressTranslationParams */

  /**
   * Specify the address. It has only the fields of its country. When the
   * country changes, a text stays if the new country has a field for it. Else
   * it comes back with its own country.
   * @type {AddressValue}
   * @bindable writable
   */
  export let value = {};

  /**
   * Specify the countries to choose from, by ISO 3166-1 code. By default, the
   * 40 countries whose fields are known. Another one has a street, a city and
   * a postal code. The country of `value` is always in the list.
   * @type {ReadonlyArray<string> | undefined}
   */
  export let countries = undefined;

  /**
   * Specify the locale of the country names. English when unset.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Add the fields for a person or a company.
   * @type {ReadonlyArray<"name" | "organization">}
   */
  export let include = [];

  /**
   * Specify the messages to show, by the name of the field in `value`. This is
   * what `validateAddress` returns, and `$address.errors` of `createForm`.
   * @type {AddressErrors}
   */
  export let errors = {};

  /** Default translation ids */
  export const translationIds = /** @type {const} */ ({
    address: "address",
    country: "country",
    fullName: "fullName",
    company: "company",
    streetAndNumber: "streetAndNumber",
    buildingFloorRoom: "buildingFloorRoom",
    city: "city",
    townOrCity: "townOrCity",
    suburb: "suburb",
    district: "district",
    townland: "townland",
    neighborhood: "neighborhood",
    state: "state",
    province: "province",
    prefecture: "prefecture",
    county: "county",
    department: "department",
    emirate: "emirate",
    area: "area",
    region: "region",
    postalCode: "postalCode",
    zipCode: "zipCode",
    postcode: "postcode",
    pinCode: "pinCode",
    eircode: "eircode",
    cep: "cep",
    optionalField: "optionalField",
    enterField: "enterField",
    enterLike: "enterLike",
  });

  /**
   * Override the labels, which depend on the country. `enterField` and
   * `enterLike` are the messages of `addressRules` and `validateAddress`.
   * @type {(id: AddressTranslationId, params: AddressTranslationParams) => string}
   */
  export let translateWithId = (id, params) =>
    addressText(id, params, translate);

  /**
   * Specify the start of the name of each field in a submitted form. With
   * `"shipping"`, the city is `shipping.locality`.
   * @type {string | undefined}
   */
  export let name = undefined;

  /**
   * Specify what comes before the `autocomplete` of each field, such as
   * `"shipping"` or `"billing"`.
   */
  export let autocompletePrefix = "";

  /**
   * Set the size of the fields.
   * Inherits the parent `Form` size when unset.
   * @type {"xs" | "sm" | "md" | "lg" | "xl" | undefined}
   */
  export let size = undefined;

  /** Set to `true` to disable all fields */
  export let disabled = false;

  /**
   * Set an id for the group. The id of a field starts with it, such as
   * `{id}-locality`.
   */
  export let id = useId("address-form");

  import { createEventDispatcher, getContext } from "svelte";
  import FormRow from "../FormRow/FormRow.svelte";
  import Select from "../Select/Select.svelte";
  import SelectItem from "../Select/SelectItem.svelte";
  import TextInput from "../TextInput/TextInput.svelte";
  import { FORM_CONTEXT_KEY } from "../constants/context-keys.js";
  import { formReset } from "../utils/form-reset.js";
  import { useId } from "../utils/id-scope.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { getTranslateContext } from "../utils/translate-context.js";
  import {
    changedFields,
    countryOptions,
    findRegion,
    getCountryFormat,
    layoutFields,
    normalizePostalCode,
    switchCountry,
  } from "./address-format.js";
  import { addressText } from "./address-text.js";

  const localeContext = getLocaleContext();

  /** @type {Partial<Record<string, string>>} */
  const AUTOCOMPLETE = {
    name: "name",
    organization: "organization",
    dependentLocality: "address-level3",
    locality: "address-level2",
    region: "address-level1",
    postalCode: "postal-code",
  };

  const dispatch = createEventDispatcher();
  const translate = getTranslateContext();
  const isFluid = !!getContext(FORM_CONTEXT_KEY)?.isFluid;
  const initialValue = copy(value);
  /**
   * What each country had that the next one has no field for.
   * @type {Map<string, AddressValue>}
   */
  const kept = new Map();

  let seen = copy(value);
  let lineCount = value?.lines?.length ?? 0;
  let resets = 0;

  $: followValue(value);
  $: country = value?.country ?? "";
  $: ({ labels, required, regions } = getCountryFormat(country));
  $: items = layoutFields(country, { include, fluid: isFluid, lineCount });
  $: effectiveLocale = locale ?? $localeContext.locale ?? "en";
  $: countryItems = countryOptions(country, effectiveLocale, countries);
  $: groupLabel = translateWithId("address", {});
  $: label = (/** @type {AddressLayoutItem} */ { field, index }) => {
    const text = translateWithId(
      index ? "buildingFloorRoom" : labels[field],
      {},
    );
    // Whether a postal code is optional depends on the country.
    const isUnsure = field === "postalCode" && !country;
    return isRequired(field, index) || isUnsure
      ? text
      : translateWithId("optionalField", { field: text });
  };
  $: nameOf = (/** @type {string} */ field) =>
    name ? `${name}.${field}` : undefined;
  // Svelte's type has no named sections.
  $: autocomplete = (/** @type {string} */ token) =>
    /** @type {any} */ (`${autocompletePrefix} ${token}`.trim());
  $: isRequired = (/** @type {string} */ field, /** @type {number} */ index) =>
    index === 0 &&
    (field === "name" || required.has(/** @type {any} */ (field)));

  /**
   * @param {AddressValue | null | undefined} address
   * @returns {AddressValue}
   */
  function copy(address) {
    return { ...address, ...(address?.lines && { lines: [...address.lines] }) };
  }

  /** @param {AddressValue} next */
  function setValue(next) {
    seen = copy(next);
    value = next;
  }

  /**
   * The page set the value. One field is an undo, and more another address.
   * @param {AddressValue} next
   */
  function followValue(next) {
    const changed = changedFields(seen, next ?? {});
    if (changed.length === 0) return;
    if (changed.length === 1 && next.country && changed[0] === "country") {
      setValue(
        switchCountry({ ...next, country: seen.country }, next.country, kept),
      );
      return;
    }
    if (changed.length > 1) kept.clear();
    seen = copy(next);
    lineCount = next?.lines?.length ?? 0;
  }

  /**
   * @param {AddressLayoutItem} item
   * @param {string} text
   */
  function setText({ field, index }, text) {
    if (field !== "lines") {
      setValue({ ...value, [field]: text });
      return;
    }
    const lines = [...(value?.lines ?? [])];
    while (lines.length <= index) lines.push("");
    lines[index] = text;
    // An empty line that the page didn't give would be a change.
    while (lines.length > lineCount && !lines[lines.length - 1]) lines.pop();
    setValue({ ...value, lines: lines.length > 0 ? lines : undefined });
  }

  /**
   * @param {AddressLayoutItem} item
   * @param {string} text
   */
  function commitText(item, text) {
    setText(
      item,
      item.field === "postalCode"
        ? normalizePostalCode(value.country, text)
        : text,
    );
    dispatch("change", value);
  }

  /** @param {Event} event */
  function handleCountry(event) {
    const next = /** @type {HTMLSelectElement} */ (event.target).value;
    if (!next || next === value?.country) return;
    setValue(switchCountry(value ?? {}, next, kept));
    dispatch("change", value);
  }

  // The fields don't know the first value of their address, so they are made
  // again from it.
  function handleFormReset() {
    kept.clear();
    setValue(copy(initialValue));
    lineCount = initialValue.lines?.length ?? 0;
    resets++;
  }
</script>

<FormRow
  role="group"
  aria-label={groupLabel}
  {...$$restProps}
  {id}
  columns={12}
>
  {#key resets}
    <Select
      class="bx--address-form__field"
      style="--ccs-address-form-column: 1 / span {isFluid ? 12 : 6}"
      id="{id}-country"
      name={nameOf("country")}
      labelText={translateWithId("country", {})}
      selected={country.toUpperCase()}
      aria-required="true"
      form={$$restProps.form}
      autocomplete={autocomplete("country")}
      invalid={!!errors?.country}
      invalidText={errors?.country}
      {size}
      {disabled}
      on:change={handleCountry}
    >
      <SelectItem value="" text="" hidden />
      {#each countryItems as option (option.value)}
        <SelectItem value={option.value} text={option.text} />
      {/each}
    </Select>
    {#each items as item (item.key)}
      {@const { field, index } = item}
      {@const error = index === 0 ? errors?.[field] : undefined}
      {#if field === "region" && regions}
        <Select
          class="bx--address-form__field"
          style="--ccs-address-form-column: {item.column}; --ccs-address-form-narrow-column: {item.narrowColumn}"
          id="{id}-region"
          name={nameOf(field)}
          labelText={label(item)}
          selected={findRegion(country, value?.region) ?? ""}
          aria-required={isRequired(field, index) ? "true" : undefined}
          form={$$restProps.form}
          autocomplete={autocomplete("address-level1")}
          invalid={!!error}
          invalidText={error}
          {size}
          {disabled}
          on:change={({ target }) =>
            commitText(item, /** @type {HTMLSelectElement} */ (target).value)}
        >
          <SelectItem value="" text="" hidden />
          {#each regions as region (region.value)}
            <SelectItem value={region.value} text={region.text} />
          {/each}
        </Select>
      {:else}
        <TextInput
          class="bx--address-form__field"
          style="--ccs-address-form-column: {item.column}; --ccs-address-form-narrow-column: {item.narrowColumn}"
          id="{id}-{item.key}"
          name={nameOf(field)}
          labelText={label(item)}
          value={field === "lines"
            ? (value?.lines?.[index] ?? "")
            : (value?.[field] ?? "")}
          aria-required={isRequired(field, index) ? "true" : undefined}
          form={$$restProps.form}
          autocomplete={autocomplete(
            AUTOCOMPLETE[field] ?? `address-line${index + 1}`,
          )}
          invalid={!!error}
          invalidText={error}
          {size}
          {disabled}
          on:input={({ detail }) => setText(item, `${detail ?? ""}`)}
          on:change={({ detail }) => commitText(item, `${detail ?? ""}`)}
        />
      {/if}
    {/each}
  {/key}
  <input
    type="hidden"
    form={$$restProps.form}
    use:formReset={handleFormReset}
  />
</FormRow>
