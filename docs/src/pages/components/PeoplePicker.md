---
components: ["PeoplePicker"]
description: A people picker finds users and groups as you type and shows each pick as a tag with an avatar, for assigning work, sharing and inviting.
---

<script>
  import { PeoplePicker } from "carbon-components-svelte";

  const people = [
    { id: "u-1042", name: "Priya Raman", email: "priya.raman@example.com" },
    { id: "u-2290", name: "Marcus Oyelaran", email: "marcus.oyelaran@example.com" },
    { id: "u-3118", name: "Hannah Lindqvist", email: "hannah.lindqvist@example.com" },
  ];
</script>

## Basic

Pass the people to pick from as `items`, and bind `value` to read or set the ones picked. Typing finds a person by the words of the name, the address and the `description`, in any order, and offers similar names when nothing fits. Press <DocKbd label="Enter" /> to add the highlighted person. The people picked stay in the list with a check mark, and a second press takes one out.

<FileSource src="/framed/PeoplePicker/PeoplePickerBasic" />

A person needs an `id` and a `name`. Everything else is optional.

| Property | Use |
| --- | --- |
| `description` | The second line of an option. The role and the city tell apart two people with one name |
| `email` | Found by typing, and the second line without a `description`. Also finds a person in a pasted list |
| `avatar` | An image URL. Without one the avatar shows initials |
| `type` | `"group"` for a team or a list. A group and a person may have the same `id` |
| `memberCount`, `members` | How many people are in a group, or who they are |
| `disabled`, `disabledReason` | Keeps a person in the list who can't be picked, and says why |

| Do | Why |
| --- | --- |
| Use for a field that names people: "Assign to", "Share with", "Invite" | The avatar and the second line show who it is |
| Use [MultiSelect](/components/MultiSelect) for a short list of roles or teams | A short list is faster to scan than to search |
| Use [TagInput](/components/TagInput) for free text such as keywords | It takes any text and has no list |

From the keyboard, <DocKbd label="Backspace" /> or <DocKbd label="ArrowLeft" /> at the start of the field moves to the tags, and <DocKbd label="Delete" /> or <DocKbd label="Backspace" /> then removes the focused one. <DocKbd label="Escape" /> closes the list first and clears the text second.

## Sharing

This dialog shows the parts of a share form together:

- People who have access already are found, but can't be picked. `disabledReason` says so, so nobody wonders where they are.
- A group is one pick, with the number of its people.
- With `allowEmail`, a whole address that isn't in the list can be invited. Its tag has an outline and an email icon.
- While somebody is invited, `inviteText` replaces the helper text. Use it to say what the person gets and sees.
- `countPeople(value)` counts each group with its people, for the button.

<FileSource src="/framed/PeoplePicker/PeoplePickerShare" />

Set `validateEmail` to check an address before it is invited. Return `true`, or the reason to show, such as "Only addresses at example.com".

## Pasting a list

Paste names or addresses with any signs between them: commas, semicolons, slashes, line breaks or spaces, as `name@example.com` or `Name <name@example.com>`. The people found become tags. The rest wait in a list below the field, each with a likely person or a reason. `unresolved` holds their texts, so a form can wait until none is left.

<FileSource src="/framed/PeoplePicker/PeoplePickerPaste" />

## One person

Set `multiple` to `false` to pick one person. Another pick replaces the first, and `value` holds at most one. Pass `suggestions` to offer likely people before anything is typed.

<FileSource src="/framed/PeoplePicker/PeoplePickerSingle" />

## Groups

By default, a group is one pick that follows the group when somebody joins. Set `groups` to `"expand"` when the people themselves are needed, such as for a meeting: the ones in the group now are added, from its `members` or from `loadMembers`.

<FileSource src="/framed/PeoplePicker/PeoplePickerGroups" />

## People on a server

Pass a `source` from `createAsyncSource` or `createPagedSource` for a directory that is too large to load. The typed text is its query, and `search` isn't used. Set `findPeople` to look up pasted entries there too. It returns one answer for each entry: the person, `{ similar: person }` for a likely one, or `null`.

<FileSource src="/framed/PeoplePicker/PeoplePickerSource" />

## Many picked

While the field has no focus, it shows the first `maxVisible` people and "+N" for the rest. Set `max` to limit how many can be picked, and `maxVisible` to `0` to always show all.

<PeoplePicker labelText="Watchers" items={people} value={people} maxVisible={2} />

## Validation

<PeoplePicker labelText="Approver" items={people} invalid invalidText="Pick somebody outside your team" />

<PeoplePicker labelText="Approver" items={people} value={[people[0]]} warn warnText="Priya Raman is away until Monday" />

## Read-only

<PeoplePicker labelText="Approver" readonly items={people} value={[people[0]]} />

## Disabled

<PeoplePicker labelText="Approver" disabled items={people} value={[people[0]]} />

## Sizes

<PeoplePicker size="sm" labelText="Small" items={people} value={[people[0]]} />
<PeoplePicker labelText="Medium" items={people} value={[people[0]]} />
<PeoplePicker size="xl" labelText="Extra large" items={people} value={[people[0]]} />
