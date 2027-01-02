---
title: Approval
layout: guide
description: "A recipe for an approval that goes from person to person: who has it now, asking for a change, and which approvals end when the text changes."
---

## Try it

You are Jonas Weber. Ask for a change, then sign in as Priya Raman, change the liability and send version 2: Lena Vogt has to approve again. Change only the payment, and her approval stays.

<FileSource src="/framed/Approval/Approval" />

The top right field stands in for the account that is signed in, and `decide` for your request.

## The parts

| On the page | Made with |
| --- | --- |
| The steps | [ProgressIndicator](/components/ProgressIndicator#flush) with `flush`, and `vertical` on a phone. The person and the date, or "1 of 2 signed", are the `secondaryLabel` |
| A step that was sent back | `invalid` and an icon of its own in the `icon` slot. `statusText` says "sent back" to screen readers |
| What is agreed on | [DescriptionList](/components/DescriptionList), with the value before the last change |
| Who did what | [Timeline](/components/Timeline) with `live`, which reads a new event to screen readers |

There is no `Approval` component. Who decides, in which order and on what comes from your app, so copy the example and edit it.

## Who has it

| Case | Rule |
| --- | --- |
| Under the title | Name the person it waits for. "In review" doesn't say whom to ask. |
| It is your turn | Show the buttons only then. Everybody else reads who decides. |
| Several people in one step | Count them, "1 of 2 signed", and name who is missing. |
| A step that comes later | Show it with its person, so that they see it coming. It can't be opened yet. |

## Yes, no, and changes

| Case | Rule |
| --- | --- |
| Approve | One press. It needs no reason and no dialog. |
| Ask for a change | One sentence is required. It goes to the author, and it stays in the history. |
| The author changes something | An approval belongs to what the person saw. Keep it while the parts they checked are the same, and ask again when one changes. |
| Before the author sends it | Say who has to approve again. |
| After a decision | The buttons are gone, so move the focus to the heading of the next step. After "Cancel", it goes back to "Ask for a change". |

Store with each approval what the person saw, not only the time. Then the rule is one comparison:

```js
const agreed = events.filter(
  (event) =>
    event.stepId === step.id &&
    event.kind === "approved" &&
    step.terms.every((term) => event.terms[term] === terms[term]),
);
```

Check on the server who may approve, and that they saw the newest version.

## In a list

In a table, the same approval is a [StepLine](/components/StepLine#people) with people. The column beside it says it in words, so the line needs no `labelText` and can leave on a phone.

<FileSource src="/framed/Approval/ApprovalList" />
