---
title: Names and values
layout: guide
description: "A recipe for the variables of a service: paste many lines at once, hide secrets, check everything, then save it in one step."
keywords: ["environment variables", "env", "secrets", "key value", "settings", "paste", "configuration"]
---

## Try it

A colleague sent the variables for a new tariff service. Press "Add", and paste these lines:

```bash
# From Jonas, for the new tariff service
TARIFF_API_URL=https://tariffs.lanternfield.example/v1
TARIFF_API_TOKEN=demo-tariff-77b0
export TARIFF_TIMEOUT_MS="2500"
TARIFF_REGION="north "
TARIFF API=1
PDF_WORKERS=6
LOG_LEVEL=info
METER_API_TOKEN=demo-meter-93c4
PDF_WORKERS=8
```

<FileSource src="/framed/NamesAndValues/NamesAndValues" app />

| State | How to see it |
| --- | --- |
| Somebody else saved the same variable | Change `RETRY_LIMIT`, then save |
| A save that fails | Turn off the network in your browser's developer tools, then save |
| No variables yet | Open the example in a new tab and add `?service=meter-export` to its address |
| A slow answer | Run `sessionStorage.delay = 3000` in the console of the example |

## The parts

| On the page | Made with |
| --- | --- |
| The list | [DataTable](/components/DataTable#edit-rows) with `editable` columns, and your own field for the value in the `editCell` slot |
| The changes | [createForm](/components/Form#changes), with each variable in a list, so that its value and its note are one change |
| The bar with the count | [SaveBar](/components/SaveBar) in a `<form>`, whose `submit` opens the check first |
| A new secret | [PasswordInput](/components/PasswordInput) with `autocomplete="new-password"` |
| Old and new values | [ValueChange](/components/ValueChange) in a [DescriptionList](/components/DescriptionList) |
| The question before the page is left | [createUnsavedChanges](/components/UnsavedChanges) |

There is no `NamesAndValues` component. The rules for a name, the secrets and the requests come from your app, so copy the example and edit it.

## The list

| Case | Rule |
| --- | --- |
| A change | Nothing is sent before the save, as each save restarts the service. |
| A new name for a variable | A name can't be edited. Add the new one and delete the old one. |
| A deleted variable | It stays in the list with Undo until the save. One that was never saved goes at once. |
| A long value | One line in the list. The check shows all of it. |
| A value that is empty, or ends with a space | Say so in words. Nobody sees a space. |

## Secrets

| Case | Rule |
| --- | --- |
| The list | The server only says that there is a secret. The number of dots is always the same, so that it doesn't tell the length. |
| Show | It asks the server for this one value, which can log who did. It hides again after 30 seconds, and when the page is left. |
| Edit | The field is empty and replaces the secret. The old value isn't in it. |
| The check, the search and the address | They never have a secret value. |
| A secret of several lines, such as a key | Paste it with "Add", in quotes. A field of one line would join the lines. |

## Lines to paste

| Case | Rule |
| --- | --- |
| Lines that can't be read | They come first, with their number and the reason, and are left out. They don't stop the others. |
| A name twice | The last line counts, as it does when a service reads the file. |
| A name that is a secret already | "Replaces the secret". The page can't tell whether the value is the same. |
| A new name with `KEY`, `TOKEN`, `SECRET` or `PASSWORD` | It starts as a secret. The reader can change that. |
| The button | It says what it does: "Add 4, change 2". |
| The text | It is gone when the dialog closes, also after Cancel. |

## The save

| Case | Rule |
| --- | --- |
| Before it | One list of all changes, with the same number as in the bar. |
| It fails | The draft stays, with the new secrets in it. "Try again" doesn't ask for another check. |
| Somebody else changed the same value | Nothing is saved. Their value is next to yours, with "Keep mine" and "Take theirs". |
| Somebody else changed another value | Both changes stay, as only the changed fields are sent. |
