/** How a country writes an address. */
export interface AddressFormat {
  /**
   * The lines, separated by `%n`: `%N` name, `%O` organization, `%A` street,
   * `%D` dependent locality, `%C` locality, `%S` region, `%Z` postal code.
   */
  fmt: string;
  /** The letters of the fields an address needs. `"AC"` when unset. */
  require?: string;
  /** The pattern of a postal code. */
  zip?: string;
  /** An example of a postal code. */
  zipex?: string;
  /** What the country calls a field. */
  zipType?: string;
  stateType?: string;
  localityType?: string;
  subType?: string;
  /** Where the separator of a postal code goes, and what it is. */
  norm?: [number, string];
}

export const ADDRESS_FORMATS: Record<string, AddressFormat>;
export const ADDRESS_REGIONS: Record<string, string>;
