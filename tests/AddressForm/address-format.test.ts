import { ADDRESS_FORMATS } from "carbon-components-svelte/AddressForm/address-data.js";
import {
  addressRules,
  formatAddress,
  getCountryFormat,
  layoutFields,
  normalizePostalCode,
  validateAddress,
} from "carbon-components-svelte/AddressForm/address-format.js";

const US = {
  country: "US",
  lines: ["1840 Granby St", "Suite 300"],
  locality: "Norfolk",
  region: "VA",
  postalCode: "23517",
};

describe("layoutFields", () => {
  const columns = (country: string, options = {}) =>
    layoutFields(country, options)
      .filter(({ field }) => field !== "lines")
      .map(({ key, column, narrowColumn }) =>
        column === narrowColumn
          ? `${key} ${column}`
          : `${key} ${column}, narrow ${narrowColumn}`,
      );

  it.each([
    [
      "US",
      [
        "locality 1 / span 4, narrow 1 / span 12",
        "region auto / span 5, narrow auto / span 8",
        "postalCode auto / span 3, narrow auto / span 4",
      ],
    ],
    [
      "MX",
      [
        "dependentLocality 1 / span 12",
        "postalCode 1 / span 3, narrow 1 / span 4",
        "locality auto / span 4, narrow auto / span 8",
        "region auto / span 5, narrow auto / span 12",
      ],
    ],
    [
      "KR",
      [
        "region 1 / span 4, narrow 1 / span 6",
        "locality auto / span 4, narrow auto / span 6",
        "dependentLocality auto / span 4, narrow auto / span 12",
        "postalCode 1 / span 4",
      ],
    ],
    ["DE", ["postalCode 1 / span 4", "locality auto / span 8"]],
    // The post writes these two on lines of their own.
    ["GB", ["locality 1 / span 8", "postalCode auto / span 4"]],
    [
      "JP",
      ["postalCode 1 / span 4", "region 1 / span 6", "locality auto / span 6"],
    ],
    ["", ["locality 1 / span 8", "postalCode auto / span 4"]],
    ["AE", ["region 1 / span 12"]],
  ])("puts the fields of %s in 12 columns", (country, expected) => {
    expect(columns(country)).toEqual(expected);
  });

  it("fills the line in a fluid form", () => {
    expect(columns("JP", { fluid: true })[0]).toBe("postalCode 1 / span 12");
  });

  it("shows every street line of the value", () => {
    const keys = layoutFields("DE", { lineCount: 3 }).map(({ key }) => key);
    expect(keys.slice(0, 3)).toEqual(["lines", "lines-1", "lines-2"]);
  });
});

describe("normalizePostalCode", () => {
  it.each([
    ["GB", "sw1a1aa", "SW1A 1AA"],
    ["GB", "gir0aa", "GIR 0AA"],
    ["CA", "K1A-0B1", "K1A 0B1"],
    ["US", "95014 1234", "95014-1234"],
    ["US", " 95014 ", "95014"],
    ["JP", "1500002", "150-0002"],
    ["FR", "33 380", "33380"],
    ["NL", "1234ab", "1234 AB"],
    ["US", " 9501", " 9501"],
    ["GB", "hello  world", "hello  world"],
    ["IS", " 101", " 101"],
  ])("writes %s %j as %j", (country, typed, written) => {
    expect(normalizePostalCode(country, typed)).toBe(written);
  });

  it("knows the example of each country", () => {
    const wrong = Object.keys(ADDRESS_FORMATS).filter((country) => {
      const { postalPattern, postalExample } = getCountryFormat(country);
      return (
        postalPattern &&
        !postalPattern.test(normalizePostalCode(country, postalExample))
      );
    });
    expect(wrong).toEqual([]);
  });
});

describe("validateAddress", () => {
  it("names each field that is missing by its label in the country", () => {
    expect(validateAddress({ country: "US" })).toEqual({
      lines: "Enter the street and number.",
      locality: "Enter the city.",
      region: "Enter the state.",
      postalCode: "Enter the ZIP code.",
    });
    expect(validateAddress({ country: "GB" })).toEqual({
      lines: "Enter the street and number.",
      locality: "Enter the town or city.",
      postalCode: "Enter the postcode.",
    });
    expect(validateAddress(undefined).country).toBe("Enter the country.");
  });

  it("takes a complete address, with a region by its name", () => {
    expect(validateAddress(US)).toEqual({});
    expect(validateAddress({ ...US, region: "virginia" })).toEqual({});
  });

  it("refuses a postal code or region of another country", () => {
    expect(
      validateAddress({ ...US, postalCode: "LS1 4DY", region: "ON" }),
    ).toEqual({
      postalCode: "Enter it like 95014.",
      region: "Enter the state.",
    });
    expect(
      validateAddress({ ...US, postalCode: "9".repeat(5000) }).postalCode,
    ).toBe("Enter it like 95014.");
  });

  it("needs the name of a person if the form asks for it", () => {
    const include = ["name", "organization"] as const;
    expect(validateAddress(US, { include })).toEqual({
      name: "Enter the full name.",
    });
  });

  it("translates the messages, with the label in them", () => {
    const words: Record<string, string> = {
      city: "Ort",
      enterField: "{field} eingeben",
    };
    const translateWithId = vi.fn((id: string, { field = "" }) =>
      words[id]?.replace("{field}", field),
    );
    expect(
      validateAddress({ ...US, locality: "" }, { translateWithId }).locality,
    ).toBe("Ort eingeben");
    expect(translateWithId).toHaveBeenLastCalledWith("enterField", {
      field: "Ort",
      fieldId: "city",
    });
  });
});

describe("addressRules", () => {
  it("has a rule for each path that reads the whole address", () => {
    const rules = addressRules("from");
    const parent = { country: "US" };
    expect(rules["from.region"]("", {}, { path: "from.region", parent })).toBe(
      "Enter the state.",
    );
    expect(
      rules["from.dependentLocality"]("", {}, { path: "", parent }),
    ).toBeUndefined();
  });
});

describe("formatAddress", () => {
  it.each([
    [US, ["1840 Granby St", "Suite 300", "Norfolk, VA 23517", "United States"]],
    [
      { ...US, region: "" },
      ["1840 Granby St", "Suite 300", "Norfolk 23517", "United States"],
    ],
    [
      {
        country: "JP",
        organization: "青葉精機株式会社",
        lines: ["中央3-2-1", "青葉ビル8F"],
        locality: "仙台市青葉区",
        region: "宮城県",
        postalCode: "980-0021",
      },
      [
        "〒980-0021",
        "宮城県仙台市青葉区",
        "中央3-2-1",
        "青葉ビル8F",
        "青葉精機株式会社",
        "Japan",
      ],
    ],
    [
      { country: "SG", lines: ["1 Raffles Pl", ""], postalCode: "048616" },
      ["1 Raffles Pl", "SINGAPORE 048616", "Singapore"],
    ],
    [
      { country: "IS", lines: ["Laugavegur 1"], locality: "Reykjavík" },
      ["Laugavegur 1", "Reykjavík", "Iceland"],
    ],
    [{}, []],
  ])("writes %j", (value, lines) => {
    expect(formatAddress(value)).toEqual(lines);
  });

  it("names the country in the locale", () => {
    expect(formatAddress({ country: "DE" }, { locale: "de" })).toEqual([
      "Deutschland",
    ]);
  });
});
