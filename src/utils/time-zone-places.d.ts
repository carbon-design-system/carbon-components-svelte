/** The ISO 3166 code of the country a zone is in, such as "DE" for "Europe/Berlin". `undefined` for UTC, and for a zone's old spelling. */
export function zoneCountry(zone: string): string | undefined;

/** Large cities on a zone's time that aren't in its name, such as "Munich" for "Europe/Berlin". */
export function zoneCities(zone: string): ReadonlyArray<string>;
