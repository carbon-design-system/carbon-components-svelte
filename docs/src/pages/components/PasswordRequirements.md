---
components: ["PasswordRequirements"]
description: Password requirements list what a new password needs and check each line as people type.
keywords: ["password strength", "password rules", "policy"]
---

<script>
  import { PasswordRequirements } from "carbon-components-svelte";

  const DIGIT = /\d/;

  const requirements = [
    { id: "length", text: "At least 12 characters", test: (password) => password.length >= 12 },
    { id: "number", text: "A number", test: (password) => DIGIT.test(password) },
    { id: "spaces", text: "No spaces", test: (password) => !password.includes(" ") },
  ];
</script>

## Basic

Use it below the [PasswordInput](/components/PasswordInput) of a form that sets a password. A form that asks for an existing one doesn't need it.

Pass the password as `value`, and `requirements` in the order people should read them. Each has an `id`, a `text` and a `test`, which gets the password and returns whether it is met. An empty password meets none, so the list is there before the first letter.

<PasswordRequirements value="harbor7" {requirements} />

## In a form

Set `aria-describedby` on the field to the list's `id`, so a screen reader reads the requirements with the field. Bind `unmet` for the requirements that are missing. Let the error of the field name them after a submit, and set `invalid` to mark them in the list.

Your own fields on a requirement come back in `unmet`, such as `need` here. Say what the password needs, not what to add: someone who has typed 7 of 12 characters needs 5 more, not 12.

<FileSource src="/framed/PasswordRequirements/PasswordRequirementsForm" />

## Errors

Set `invalid` to show what is missing as errors.

<PasswordRequirements invalid value="harbor7" {requirements} />

## Hidden label

Set `hideLabel` when the text above the list already says what it is. The label stays available to screen readers.

<PasswordRequirements hideLabel value="harbor7" {requirements} />

## Choosing requirements

Length helps most. [NIST SP 800-63B](https://pages.nist.gov/800-63-4/sp800-63b.html) asks for a minimum length and a check against leaked passwords, and advises against rules on which characters to use. Check for leaked passwords on your server, and show the answer as the error of the field.

## Accessibility

Each line says "met" or "not met" after its text, and the icon has another shape for each state, so the color isn't needed. When typing pauses and the number of requirements that are met has changed, a screen reader hears "2 of 3 requirements met". Translate these with `metText`, `unmetText` and `statusText`.
