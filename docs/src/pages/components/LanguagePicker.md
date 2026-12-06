---
components: ["LanguagePicker"]
description: Language pickers choose a language by its BCP 47 tag, with each name shown in the page's language and in the language itself.
---

<script>
  import { LanguagePicker, LayoutDirection } from "carbon-components-svelte";
</script>

## Basic

Create a picker with a label. The list and the names come from the browser's own `Intl` data, so the component ships none of it. Each row shows the language in the page's language and in itself, such as "French" beside "français", with the tag at the end of the row.

Type to search by either name or by the tag. <DocKbd label="ArrowDown" /> opens the menu, <DocKbd label="Enter" /> picks the highlighted language and <DocKbd label="Escape" /> closes the menu.

<LanguagePicker labelText="Language" />

## Helper text

Add helper text below the field with `helperText`.

<LanguagePicker labelText="Content language" helperText="Search results and emails use this language" />

## Hidden label

Hide the label visually by setting `hideLabel` to `true`. The label remains available to screen readers.

<LanguagePicker labelText="Language" hideLabel />

## Value

### Bind the value

Bind `value` to read or set the language. It holds the BCP 47 tag, such as `"fr"` or `"pt-BR"`, and an empty string when nothing is chosen. A deprecated tag such as `"iw"` selects the language it became, Hebrew. The `change` event fires when the user chooses or clears a language, and carries both names and the direction the language is written in.

<FileSource src="/framed/LanguagePicker/LanguageBinding" />

### Detect

Set `detect` to `true` to fill an empty field with the browser's best language that the list has, once the field has mounted. A browser set to `"pt-BR"` gets Portuguese from a list that has no variants. No `change` event fires for it.

<LanguagePicker labelText="Interface language" detect />

### Restrict the list

Pass `values` to list only the languages you support, in your order.

<LanguagePicker labelText="Supported languages" values={["en", "de", "fr", "es", "pt-BR", "ja", "ar", "he"]} />

## Variants

Set `variants` to add the script and region variants people most often need, such as Brazilian and European Portuguese, Latin American Spanish, and Simplified and Traditional Chinese. They sit next to their language.

<LanguagePicker labelText="Language" variants value="pt-BR" />

### Dialect names

Set `languageDisplay` to `"dialect"` to name a variant the way people say it, where the browser knows one: "Brazilian Portuguese" instead of "Portuguese (Brazil)". The default, `"standard"`, sorts variants beside their language.

<LanguagePicker labelText="Language" variants languageDisplay="dialect" value="pt-BR" />

## Locale

Set `locale` to write the names in another language. The language's own name stays in its own language, whatever the locale, and is written in the language's own direction. The field and the open menu rename when it changes at runtime, and the list is sorted for the locale.

<FileSource src="/framed/LanguagePicker/LanguageLocale" />

`locale` is never read from the browser, so the server and the first paint of the browser write the same names. To follow the user's language, set it after mount. Where the browser has no data for a locale, the names are in English. The same goes for a language's own name: where the browser has no data for it, the row shows only the name in the page's language.

### Right-to-left

The tag is written left to right, so "pt-BR" keeps its order on a right-to-left page. Arabic and Hebrew names are set right to left wherever they appear. Set the direction with [LayoutDirection](/components/LayoutDirection).

<LayoutDirection dir="rtl">
  <LanguagePicker labelText="اللغة" locale="ar" values={["en", "ar", "he", "fr"]} value="ar" />
</LayoutDirection>

## Sizes

Set `size` to control field height. The default is `md`.

### Extra-large

Set `size` to `"xl"` for a more prominent field.

<LanguagePicker size="xl" labelText="Language" />

### Small

Set `size` to `"sm"` for a more compact field.

<LanguagePicker size="sm" labelText="Language" />

### Extra-small

Set `size` to `"xs"` for the most compact field.

<LanguagePicker size="xs" labelText="Language" />

## States

Reflect validation and interaction states.

### Invalid

Indicate an invalid state with an error message by setting `invalid` and providing `invalidText`.

<LanguagePicker labelText="Content language" invalid invalidText="Choose the language your documents are written in." />

### Warning

Indicate a warning state with a message by setting `warn` and providing `warnText`.

<LanguagePicker labelText="Interface language" warn warnText="Translations are incomplete. Some screens show English." value="ja" />

### Disabled

Set `disabled` to `true` to prevent user interaction.

<LanguagePicker labelText="Language" disabled value="fr" />

### Read-only

Display a non-editable value with `readonly`.

<LanguagePicker labelText="Language" readonly value="fr" />

## Form submission

Set `name` to post the tag with a form. The visible field holds the name, so a hidden input carries the tag, and a disabled picker posts nothing.

Set `required` to keep the form from submitting while the field is empty. When a submit is blocked, the field shows its invalid state instead of the browser's error bubble, and the first such field takes focus. The message is "Select an item", and your own `invalid` and `invalidText` take precedence. The state clears once a language is chosen or the form resets.

<FileSource src="/framed/LanguagePicker/LanguageForm" />

## Server rendering

The server renders the field with the selected language's name and no menu, so the list cannot differ between the server and the browser.

| Do | Why |
| :--- | :--- |
| Leave `locale` set to the page's language | The names are the same on the server and in the browser |
| Pass `values` for the languages you ship | The browser cannot list languages, so the default is every two-letter code it can name, about 180 |
| Use `variants` only where the variant changes the content | Spelling and vocabulary differ, but a long list of regions is noise |

## Usage

| Use | When |
| :--- | :--- |
| `LanguagePicker` | The value is a language, such as the interface or content language |
| [CountryPicker](/components/CountryPicker) | The value is a country or territory, such as a billing or shipping address |
| [TimezonePicker](/components/TimezonePicker) | The value is an IANA time zone, such as for a schedule or a meeting |
| [ComboBox](/components/ComboBox) | The list is your own data, such as the regions your service runs in |
| [Select](/components/Select) | A short, fixed list where search adds nothing |
