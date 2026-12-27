---
title: Messages
layout: guide
description: Which component tells people what happened, how long the message stays, and how to word it.
---

## Which one to use

Put a message as close as possible to what it is about: the field, the row, the section, then the page. A toast is only for something the user started that ends out of view.

| What happened | Use | It goes when |
| :--- | :--- | :--- |
| The user pressed something and sees the result | The new state in the row, or text beside the button, such as [InlineLoading](/components/InlineLoading) or [SavingStatus](/components/SavingStatus) | The user goes on |
| A value isn't valid | `invalidText` on the field, and an [ErrorSummary](/components/ErrorSummary) in a long form | The value is valid |
| A part of the page doesn't work | [InlineNotification](/components/InlineNotification) in that part | It works again |
| A dialog can't do what was asked | [InlineNotification](/components/InlineNotification) in the open dialog | The user corrects it or closes the dialog |
| Nothing happened, but there is something to know first | [Callout](/components/Callout) | It stays |
| Something is true for everyone, such as an incident or being offline | [ShellBanner](/components/ShellBanner) | It is over |
| Something the user started ended out of view | [A toast](/components/NotificationQueue#keep-a-list-of-messages), and the bell | The toast after 5 seconds. The bell keeps it. |
| Something happened without the user | The bell, with a [NotificationsPanel](/components/NotificationsPanel) | It is read, or solved |

| Do | Why |
| :--- | :--- |
| Say each thing in one place. | A toast for a change the user can see on the page is read twice. |
| Keep what needs somebody until it is solved. | Closing the toast doesn't solve it. Set `needsAction`, and call `resolve` when it's done. |
| Make several messages with one cause one message. | "12 instances restarted" is one thing to read. Give the messages the same `key`. |
| Leave errors out of toasts that close on their own. | Nobody can act on a message that is gone. |

## One message from start to end

A problem is one message that changes, not a new one for each step. The backup below fails, gets room, runs again, and is solved. Press "Make room" to start. It keeps its `id` all the way, so nothing is left that says "failed" once it works.

<FileSource src="/framed/Messages/MessagesBackup" />

## Jobs

Follow a job with [`promise` or `update`](/components/NotificationQueue#follow-a-job). Each state answers whether people have to wait.

| State | The message says | Example |
| :--- | :--- | :--- |
| Uploading | Not to close the page yet | "Uploading customers.csv. Keep this page open." |
| Running | That it goes on without them, and for how long | "Importing customers.csv. About 3 minutes left. You can leave this page." |
| Done | What there is now, with a link to it | "Imported customers.csv. 20,000 rows" |
| Partly done | Both numbers, and the way to the rest | "Imported 19,988 of 20,000 rows. Show 12 rows with errors" |
| Failed | The cause, what is still safe, and one way on | "Import of customers.csv failed. The file has no column "email". Nothing was imported." |
| Stopped | Who stopped it, and what stays | "You stopped the import. 8,200 rows were imported and stay." |

## When it doesn't work

Keep the header and the side navigation in each of these. Without them, a person who can't open one page can't get to the others.

| Case | Show | Way on |
| :--- | :--- | :--- |
| Offline | [ShellBanner](/components/ShellBanner#announcements) with `announce`. Keep what's on the page, and say how old it is. | None. It goes when the connection is back. |
| A service is down | [InlineNotification](/components/InlineNotification) in its part of the page. The rest works on. | "Try again", and a link to the status page |
| Signed out | A [Modal](/components/Modal) over the page, so that nothing typed is lost | Sign in, then go on at the same place |
| No access | [EmptyState](/components/EmptyState) in place of the content | Who can give access, or a button that asks for it |
| Not found | [EmptyState](/components/EmptyState) in place of the content | The list that it would be in, or a search |

## All notifications

The panel behind the bell shows the newest messages. Link it to a page with all of them, where people can search. The page can use the same `NotificationsPanel` with a store that holds fewer messages. Set `--ccs-notifications-panel-max-height` to `none`, so that the page scrolls and not the panel.

<FileSource src="/framed/Messages/MessagesPage" />

## Settings

Ask two questions in place of a table with a checkbox for each message and channel.

| Question | Answers |
| :--- | :--- |
| What do you want to know about? | Only what needs me, also what I started, or everything in my projects |
| When do you want mail? | Never, once a day, or after an hour if nobody has solved it |

The last answer keeps mail for what is still open. What needs the user is always behind the bell, whatever they choose.

## Words

| Do | Instead of |
| :--- | :--- |
| Name the thing and what happened in the title, so that it's enough on its own: "Backup of accounts-db failed". | "Error", "Something went wrong" |
| Name what the button does: "Make room". | "OK", "Fix" |
| Offer "Try again" only when the cause can pass by itself. | "Try again" while the bucket is full |
| Say what is still safe: "Yesterday's backup is safe." | Leaving people to wonder what they lost |
| Put an error code last, after the text. | "Error 507: Backup failed" |
| Say it plainly. | "Sorry", "Oops", exclamation marks |

## Screen readers

| Message | What is said |
| :--- | :--- |
| Toast, inline notification | Its text, when it appears. Set `role="alert"` only for what can't wait. |
| Banner | Nothing at page load. With `announce`, its text when it opens. |
| A message that arrives while the panel is open | Its title, or how many arrived |
| Bell | Its label. Put the number in it: "Notifications, 2 need attention". |
