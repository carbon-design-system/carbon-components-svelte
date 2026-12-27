---
components: []
description: createOutbox sends actions that each count, such as payments or orders, one by one when there is a connection, and never twice by itself.
keywords: ["offline", "queue", "sync", "retry", "idempotency"]
---

## Basic

`createOutbox` is a store for actions that each count: payments, orders, messages, approvals. They wait for a connection, then go out one by one, oldest first. For a form, where only the last value counts, use `createAutosave` with a [SavingStatus](/components/SavingStatus).

```js
import { createOutbox } from "carbon-components-svelte";

const outbox = createOutbox(
  (payment, { key }) => post("/payments", payment, { "Idempotency-Key": key }),
  {
    check: (key) => get(`/payments/${key}/status`),
    isRejected: (error) => error instanceof HttpError && error.status < 500,
  },
);

outbox.add({ payee: "Harlan Optik GmbH", amount: 1240 });
```

Destroy the outbox when its owner goes away, by returning `outbox.destroy` from `onMount`. It stops after the item that is on its way.

## No answer

A request that breaks off may have worked. A second try could pay twice, and dropping it could lose the payment. Its item gets the state `unknown`, and nothing else goes out until that is settled.

Set `check` to ask the server. It runs a second after the request broke off, then less and less often, and again as soon as the browser is online. Without `check`, a person has to find out and call `settle`.

Turn "Answers get lost" on, pay another, then turn it off.

<FileSource src="/framed/Outbox/OutboxPayments" />

An item keeps its key for all tries. Send the key with the request and have the server count each key once. The library can't do that part, and without it a payment can still go out twice: the first request may arrive after `check` said `"missing"`.

## States

| State | Means | Next |
| --- | --- | --- |
| `waiting` | Not sent | Goes out in turn |
| `held` | `hold` gave a reason, such as a limit | `release(key)` |
| `sending` | On its way | |
| `unknown` | Broke off, no answer | `check`, or `settle(key, "done")`, `"missing"` or `"rejected"` |
| `rejected` | The server refused it. The others go on | `remove(key)`, then `add` the corrected one |
| `done` | Accepted | `remove(key)` |

`isRejected` says which errors are a refusal. Any other error counts as no answer, which is the safe side. Return a text to use it as the item's `reason`.

A corrected item gets a new key, as a server may remember the refusal under the old one. `remove` does nothing while an item is `sending` or `unknown`.

## Storage

Set `load` and `save` to keep the items when the page closes. The items are plain data, so IndexedDB can store them as they are. An item that was on its way when the page closed comes back as `unknown`.

```js
import { get, set } from "idb-keyval";

const outbox = createOutbox(sendPayment, {
  check: checkPayment,
  load: () => get("payments"),
  save: (items) => set("payments", items),
  name: "payments",
});
```

- **Nothing goes out before it is stored.** If `load` or `save` fails, the store has the `error` and sends nothing until `retry()`.
- **Tabs take turns.** Tabs with the same `name` send one at a time and see each other's items. `load` runs before every change, so keep it quick. This needs the Web Locks API, which browsers only have on HTTPS and localhost.
- **Done items stay** until you remove them.

Without `save`, the page asks before it closes while items would be lost. With it, only while one is on its way. Set `beforeUnload` to `false` to turn that off.

## Connection

The outbox follows the browser's `online` and `offline` events. A network without internet still counts as online there. For a check of your own, set `offline` to `false` and call `setOnline`.

## Show the items

`$outbox` has `items`, `counts` for each state, `online`, `ready` and `error`. A list of items is a [DataTable](/components/DataTable). Say in words what each state means for the person: "No answer yet" is not "Failed". Announce what needs them, not each item that goes out.
