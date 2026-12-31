---
title: Roles and permissions
layout: guide
description: "A recipe for a page that says what each role can do: a level for each group, roles that build on each other, and who is affected before a change is saved."
---

## Try it

Set "Payments" of the accountants to "Full access" and "Suppliers" to "Can view", then press "Save". The dialog counts the people who get and lose each permission. After saving, open the "Compare" tab to see the roles side by side.

<FileSource src="/framed/RolesAndPermissions/RolesAndPermissions" />

The page is a [ListDetail](/components/ListDetail) with an [Accordion](/components/Accordion) of [Checkbox](/components/Checkbox) and [ChangedField](/components/ChangedField), a [SaveBar](/components/SaveBar), and a [ConfirmModal](/components/ConfirmModal). The `save` function stands in for your request.

## A recipe, not a component

The library has the parts but no component for permissions. The groups, the levels, and which permissions shouldn't be combined come from your app, so copy the examples and edit them.

## Where a permission comes from

A role stores what it adds and the role it builds on. Walk up from the role to find what it can do, and who gives it:

```js
function findSource(roles, roleId, permissionId) {
  const role = roles.find(({ id }) => id === roleId);
  if (!role || role.own.includes(permissionId)) return role;
  return findSource(roles, role.from, permissionId);
}
```

| Case | Rule |
| --- | --- |
| The permission comes from another role | The checkbox is read-only, and its helper text names the role. |
| Levels below what the other role gives | Leave them out of the list. |
| The checkboxes fit no level | The level says "Custom". It is in the list only then, and disabled. |
| Two permissions that should stay with two people | Warn at the row as soon as one role has both, and again in the dialog. Look at the roles that build on this one too, and name them. |

## Changes

| Moment | Rule |
| --- | --- |
| Another role is opened | Keep the changes: create one form for each role when the page starts. The list says "2 changed" in place of the number of people. |
| Save | Ask when the change affects anybody, also when they only get a permission. Without anybody, save at once. |
| In the dialog | Count the people for each permission. A role that builds on this one may have it anyway. |
| After saving | Move the focus to the name of the role, with `returnFocusTo` on the SaveBar. |

Name the form fields without dots, such as `payments-release`. [createForm](/components/Form) reads `payments.release` as a field in a group.

Check every permission on the server too. What this page shows doesn't protect anything.

## Compare

The table answers who can do what. "Only differences" hides the permissions that every role has or lacks. On a phone it compares two roles.

<FileSource src="/framed/RolesAndPermissions/CompareRoles" />
