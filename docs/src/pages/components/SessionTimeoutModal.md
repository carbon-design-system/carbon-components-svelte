---
components: ["SessionTimeoutModal"]
description: A session timeout modal asks users who have gone idle if they are still there before they are signed out, and lets them sign in again without leaving the page.
keywords: ["idle", "inactivity", "session expiry", "auto logout", "sign in again", "WCAG 2.2.1"]
---

## Default

Create a timer with `createIdleTimer`, and pass it to the dialog, which starts it. `timeout` is how long nothing may happen, in milliseconds. Two minutes before the end, the dialog asks if the user is still there. The close button and <DocKbd label="Escape" /> mean "Stay signed in".

When the time is up, the same dialog asks the user to sign in again. The page stays behind it, with everything typed so far. Put the way to sign in, such as a password field, in the `signIn` slot, and call `timer.reset()` when it worked.

The dialog can't know what becomes of unsaved work. Say it with `note` before the end, and `endedNote` after it.

<FileSource src="/framed/SessionTimeoutModal/SessionTimeoutModal" />

## When the server sets the end

Set `expiresAt` instead of `timeout` when the session ends at a fixed time, such as the `exp` of a token. Activity then doesn't move the end, and the dialog doesn't say how long nothing happened.

`onExtend` runs when the user stays signed in. Return the new end of the session. If it throws, an error stands in the dialog, and the time goes on. Without a `signIn` slot, "Sign in" is the first thing in focus, for an app that signs in through another page or window.

Call `timer.setExpiresAt()` when the end changes, such as with a new token. If the server says that the session is over, call `timer.setExpiresAt(Date.now())`.

<FileSource src="/framed/SessionTimeoutModal/SessionTimeoutServer" />

A device's clock can be minutes off. Pass the server's time as `serverNow` to correct it.

```js
const timer = createIdleTimer({
  expiresAt: token.exp * 1000,
  serverNow: Date.parse(response.headers.get("Date")),
});
```

## Activity

A press, a key, the mouse wheel, and coming back to the tab count as activity. Set `events` to change the list. Call `timer.activity()` for what the page can't see, such as a video call. A page that scrolls by itself doesn't count.

Once the question is there, activity no longer counts: the user has to answer.

With `onExtend`, activity calls it too, with the `reason` `"activity"`, so that the server's session goes on as well. It does so at most once per `heartbeat`, by default half the time before the question. Set `heartbeat` to `false` to call it for the user's answer only.

## Several tabs

Set `crossTab` to share the session between the tabs of an app. Activity in one counts for all, "Stay signed in" closes the question in all, and signing out ends the session in all. Set `channelName` when two apps have the same origin.

`onExpire` runs in every tab. Call the server for `remote: false` only.

`timer.reset()` closes the dialog in the other tabs too. **Check that the same person signed in before you call it.** If it's somebody else, load the page again instead, as the other tabs still show the work of the first one.

```js
const timer = createIdleTimer({
  timeout: 30 * 60 * 1000,
  crossTab: true,
  onExpire: ({ remote }) => {
    if (!remote) fetch("/sign-out", { method: "POST" });
  },
});

async function signIn() {
  const user = await requestSignIn(password);
  if (user.id === currentUser.id) timer.reset();
  else location.reload();
}
```

"Other account" only dispatches `signin:other`. Set `otherAccountText` to an empty string to leave the button out.

## Leave the page instead

The page stays readable behind the dialog. On shared computers, or with sensitive data, go to another page in `onExpire`. With [UnsavedChanges](/components/UnsavedChanges), turn off the browser's own question first.

```js
const timer = createIdleTimer({
  timeout: 5 * 60 * 1000,
  onExpire: () => {
    unsavedChanges.setBeforeUnload(false);
    location.assign("/signed-out");
  },
});
```

## A save that failed

A request that was sent after the session ended fails, although nothing is wrong with it. Keep it, and send it again once the user is signed in.

```js
let retry;

async function save() {
  const response = await fetch("/contracts", { method: "POST", body });
  if (response.status !== 401) return;
  retry = save;
  timer.setExpiresAt(Date.now());
}

async function signIn() {
  await requestSignIn(password);
  timer.reset();
  retry?.();
  retry = undefined;
}
```

## Accessibility

- [WCAG 2.2.1](https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable) asks for at least 20 seconds to answer. Keep the two minutes of `warnBefore`, or more for a long form.
- Screen readers hear the time left at 60, 30 and 10 seconds, not each second. Set `announceAt` and `announcement` to change that.
- The focus is on "Stay signed in" before the end, and on the first field after it. When the dialog closes, it goes back to where it was.
- [WCAG 2.2.5](https://www.w3.org/WAI/WCAG22/Understanding/re-authenticating) asks that users can go on without losing data after they sign in again.

## Sleep and hidden tabs

The timer reads the clock instead of counting. After a sleep, the dialog shows the time that is left, or that the session has ended. The server still has to end the session by itself, as a page can be closed.

## Server rendering

Nothing runs on the server, which renders a closed dialog.
