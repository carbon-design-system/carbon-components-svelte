---
components: ["AddressForm"]
description: An address form asks for an address with the fields of its country, in the order people there write them.
keywords: ["shipping address", "billing address", "postal code", "zip code", "autofill"]
---

## Default

Bind `value` to the address, and pass the store of its group from [createForm](/components/Form#values-errors-and-changes). `addressRules` returns a rule for each field, so each error has its own link in the `ErrorSummary`. Put it in a [FormSection](/components/FormSection) for a title.

<FileSource src="/framed/AddressForm/AddressForm" />

## Value

`value` has only the fields of its country.

| Name | Holds |
| --- | --- |
| `country` | The ISO 3166-1 code, such as `"GB"`. |
| `lines` | A list of the street and number, and the building, floor or room. |
| `locality` | The city, town or suburb. |
| `region` | The state, province or prefecture: its code where the country has a list, such as `"CA"`, else the text as typed. |
| `postalCode` | The postal code, as the country writes it. |
| `dependentLocality` | The district or neighborhood. |
| `name`, `organization` | The person and the company, with `include`. |

When users choose another country, a text stays if the new country has a field for it. The others come back when users return to their country. A page that sets only `country`, such as an undo in a [SaveBar](/components/SaveBar), gets the same.

## Countries

40 countries have their own fields. Any other one has a street, a city and a postal code. Set `countries` to offer fewer or others. The country of `value` is always in the list, so a saved address doesn't change by itself. `locale` sets the language of the names.

<FileSource src="/framed/AddressForm/AddressFormCountries" />

## A person or a company

Set `include` to ask for a `name`, an `organization`, or both. A name is needed then, so pass the same list to `addressRules`.

<FileSource src="/framed/AddressForm/AddressFormInclude" />

## Write an address

`formatAddress` returns the lines of an address as the country writes them, with the name of the country last. Set `dir="auto"` on the element around them, so an address in another script than the page reads the right way.

```js
formatAddress({
  country: "US",
  lines: ["1840 Granby St"],
  locality: "Norfolk",
  region: "VA",
  postalCode: "23517",
});
// ["1840 Granby St", "Norfolk, VA 23517", "United States"]
```

## Without createForm

`validateAddress` returns the messages of the wrong fields. Pass them as `errors` when you want them to show. The form shows none by itself.

<FileSource src="/framed/AddressForm/AddressFormErrors" />

It checks what the country needs and the pattern of its postal code, not whether the address exists.

## Autofill

Each field has an `autocomplete` value, so browsers and password managers can fill it in. For two addresses on a page, set `autocompletePrefix` to `"shipping"` and `"billing"`. For a form that the browser submits, set `name`: with `"shipping"`, the city is `shipping.locality`, and `shipping.lines` comes once for each line.

## Labels

Labels are in the language of the page, not of the address, and follow the country: "State", "Province" or "Prefecture". Translate them with `translateWithId` or `setTranslateContext`. `enterField` gets the label as `field`, and its id as `fieldId` for a language where the sentence depends on it.

## Source of the data

The fields, postal codes and regions come from the address data of [libaddressinput](https://github.com/google/libaddressinput), Copyright 2021 Google LLC, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The data was changed: it has fewer countries and fields, and some entries are corrected. An app that doesn't use `AddressForm` or its functions doesn't ship it.
