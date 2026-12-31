import { render, screen, waitFor } from "@testing-library/svelte";
import type { AddressValue } from "carbon-components-svelte/AddressForm/address-format.js";
import { addressRules } from "carbon-components-svelte/AddressForm/address-format.js";
import { createForm } from "carbon-components-svelte/Form/create-form.js";
import { tick } from "svelte";
import { get } from "svelte/store";
import { user } from "../utils/user";
import Fixture from "./AddressForm.test.svelte";
import StoreFixture from "./AddressFormStore.test.svelte";

const US = {
  country: "US",
  lines: ["1840 Granby St"],
  locality: "Norfolk",
  region: "VA",
  postalCode: "23517",
};
const DE = {
  country: "DE",
  lines: ["Rheinuferstraße 12"],
  postalCode: "50667",
  locality: "Köln",
};

const field = (name: string) =>
  screen.getByLabelText<HTMLInputElement | HTMLSelectElement>(name);
const labels = () =>
  [...document.querySelectorAll("label")].map((label) => label.textContent);

const setup = (props: Record<string, unknown> = {}) => {
  let value: AddressValue = {};
  const onChange = vi.fn();
  const view = render(Fixture, {
    props: {
      onChange,
      onValue: (next: AddressValue) => {
        value = next;
      },
      ...props,
    },
  });
  return { ...view, onChange, value: () => value };
};

describe("AddressForm", () => {
  it("asks for the fields of the country, in its order", async () => {
    setup({ value: DE });
    expect(labels()).toEqual([
      "Country",
      "Street and number",
      "Building, floor or room (optional)",
      "Postal code",
      "City",
    ]);

    await user.selectOptions(field("Country"), "GB");
    expect(labels().slice(3)).toEqual(["Town or city", "Postcode"]);
    expect(field("Country")).toHaveFocus();
  });

  it("has a postal code before a country is chosen", () => {
    setup();
    expect(field("Country")).toHaveDisplayValue("");
    expect(labels()).toEqual([
      "Country",
      "Street and number",
      "Building, floor or room (optional)",
      "City",
      "Postal code",
    ]);
  });

  it("has a country that isn't in the list, with a postal code", () => {
    setup({ value: { country: "IS" }, countries: ["DE", "FR"] });
    expect(field("Country")).toHaveDisplayValue("Iceland");
    expect(
      [...(field("Country") as HTMLSelectElement).options].map(
        ({ text }) => text,
      ),
    ).toEqual(["", "France", "Germany", "Iceland"]);
    expect(field("Postal code (optional)")).toBeInTheDocument();
  });

  it("keeps what the new country has, and gives the rest back", async () => {
    const { value } = setup({ value: US });
    await user.selectOptions(field("Country"), "GB");
    expect(value()).toEqual({
      country: "GB",
      lines: ["1840 Granby St"],
      locality: "Norfolk",
    });

    await user.type(field("Postcode"), "LS1 4DY");
    await user.selectOptions(field("Country"), "US");
    expect(value()).toEqual(US);
    await user.selectOptions(field("Country"), "GB");
    expect(value().postalCode).toBe("LS1 4DY");
  });

  it("doesn't take a region for one with the same code elsewhere", async () => {
    const { value } = setup({ value: { ...US, region: "WA" } });
    await user.selectOptions(field("Country"), "AU");
    expect(value().region).toBeUndefined();
  });

  it("does the same when the page sets the country", async () => {
    const { rerender, value } = setup({ value: DE });
    await user.selectOptions(field("Country"), "GB");
    expect(value().postalCode).toBeUndefined();
    await rerender({ value: { ...value(), country: "DE" } });
    expect(value()).toEqual(DE);
    expect(field("Postal code")).toHaveValue("50667");
  });

  it("forgets what it kept when the page sets another address", async () => {
    const { rerender, value } = setup({ value: DE });
    await user.selectOptions(field("Country"), "GB");
    await rerender({ value: US });
    await user.selectOptions(field("Country"), "GB");
    await user.selectOptions(field("Country"), "DE");
    expect(value().postalCode).toBeUndefined();
  });

  it.each([
    ["US", "ZIP code"],
    ["", "Postal code"],
  ])(
    "keeps what a browser fills in with the country last, from %j",
    async (country, postalCode) => {
      const { value } = setup({ value: { country } });
      const fill = (name: string, text: string) => {
        const input = field(name);
        input.value = text;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
      };
      fill("Street and number", "27 Mill Lane");
      fill("City", "Leeds");
      fill(postalCode, "LS1 4DY");
      fill("Country", "GB");
      await tick();
      expect(value()).toEqual({
        country: "GB",
        lines: ["27 Mill Lane"],
        locality: "Leeds",
        postalCode: "LS1 4DY",
      });
      expect(field("Postcode")).toHaveValue("LS1 4DY");
    },
  );

  it("tidies a postal code, and leaves other text as typed", async () => {
    const { value } = setup({ value: { country: "GB" } });
    await user.type(field("Postcode"), "ls14dy");
    expect(field("Postcode")).toHaveValue("ls14dy");
    await user.tab();
    expect(field("Postcode")).toHaveValue("LS1 4DY");
    await user.clear(field("Postcode"));
    await user.type(field("Postcode"), " leeds");
    await user.tab();
    expect(value().postalCode).toBe(" leeds");
  });

  it("holds the street lines in a list, without an empty one at the end", async () => {
    const { value } = setup({ value: { country: "DE" } });
    const building = field("Building, floor or room (optional)");
    await user.type(building, "2");
    expect(value().lines).toEqual(["", "2"]);
    await user.clear(building);
    expect(value().lines).toBeUndefined();
    await user.type(field("Street and number"), "A");
    expect(value().lines).toEqual(["A"]);
  });

  it("sends `change` once for a change", async () => {
    const { onChange } = setup({ value: DE });
    await user.click(field("City"));
    await user.tab();
    expect(onChange).not.toHaveBeenCalled();
    await user.type(field("City"), "n");
    await user.tab();
    expect(onChange.mock.calls).toEqual([[{ ...DE, locality: "Kölnn" }]]);
    await user.selectOptions(field("Country"), "AT");
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("goes back to its first address with the form", async () => {
    const { value } = setup({ value: DE });
    await user.type(field("City"), "n");
    await user.selectOptions(field("Country"), "US");
    await user.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(value()).toEqual(DE));
    expect(field("Country")).toHaveValue("DE");
    expect(field("Postal code")).toHaveValue("50667");
    expect(field("City")).toHaveValue("Köln");
  });

  it("names its fields for a form and the browser", () => {
    setup({
      value: US,
      include: ["organization"],
      name: "ship",
      autocompletePrefix: "shipping",
    });
    const form = document.querySelector("form");
    expect([...new FormData(form as HTMLFormElement)]).toEqual([
      ["ship.country", "US"],
      ["ship.organization", ""],
      ["ship.lines", "1840 Granby St"],
      ["ship.lines", ""],
      ["ship.locality", "Norfolk"],
      ["ship.region", "VA"],
      ["ship.postalCode", "23517"],
    ]);
    expect(field("State")).toHaveAttribute(
      "autocomplete",
      "shipping address-level1",
    );
  });

  it("shows the errors of the fields it has", () => {
    setup({
      value: DE,
      errors: { lines: "No such street.", region: "No such region." },
    });
    expect(field("Street and number")).toHaveAccessibleErrorMessage(
      "No such street.",
    );
    expect(field("Building, floor or room (optional)")).toBeValid();
    expect(screen.queryByText("No such region.")).not.toBeInTheDocument();
  });
});

describe("AddressForm with createForm", () => {
  const create = (address: AddressValue) => {
    const submit = vi.fn();
    const form = createForm({
      id: "payee",
      initialValues: { address },
      rules: addressRules("address"),
      submit,
    });
    render(StoreFixture, { props: { form } });
    return { form, submit };
  };

  it("lists each error with the id of its field", async () => {
    const { form, submit } = create({ country: "US", postalCode: "123" });
    await user.click(screen.getByRole("button", { name: "Save" }));
    const errors = get(form.errorList);
    expect(errors.map(({ message }) => message)).toEqual([
      "Enter the street and number.",
      "Enter the city.",
      "Enter the state.",
      "Enter it like 95014.",
    ]);
    for (const { fieldId } of errors)
      expect(document.getElementById(fieldId)).toBeInvalid();
    expect(submit).not.toHaveBeenCalled();
  });

  it("shows a wrong postal code when the user leaves it", async () => {
    create(DE);
    await user.type(field("Postal code"), "x");
    expect(field("Postal code")).toBeValid();
    await user.tab();
    await waitFor(() =>
      expect(field("Postal code")).toHaveAccessibleErrorMessage(
        "Enter it like 26133.",
      ),
    );
  });

  it("gets the postal code back when the change of country is undone", async () => {
    const { form } = create(DE);
    await user.selectOptions(field("Country"), "GB");
    expect(get(form.changes).map(({ name }) => name)).toEqual([
      "address.country",
      "address.postalCode",
    ]);
    form.undo("address.country");
    await waitFor(() => expect(get(form.dirty)).toBe(false));
    expect(field("Postal code")).toHaveValue("50667");
  });
});
