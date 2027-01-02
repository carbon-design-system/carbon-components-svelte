// The log and the server for the example of "Audit log".

export type Kind = "access" | "keys" | "data";

export interface AuditEvent {
  id: string;
  /** In UTC. */
  at: string;
  who: string;
  /** The sentence goes on with `verb`, `what` and `rest`. */
  verb: string;
  what: string;
  rest: string;
  kind: Kind;
  refused: boolean;
  from: string;
  code: string;
  /** Name, before and after. */
  changes: [string, string, string][];
}

export interface EventQuery {
  q: string;
  /** Any of the kinds, and only refused ones with `"refused"`. */
  kinds: string[];
  /** In milliseconds, both included. */
  from: number;
  to: number;
  oldestFirst?: boolean;
  page?: number;
  pageSize?: number;
}

type Draft = Partial<AuditEvent> &
  Pick<AuditEvent, "who" | "verb" | "what" | "code">;

const DAY = 86_400_000;
const NOW = Date.parse("2026-12-24T08:41:00Z");
const opened = Date.now();

/**
 * The time of the server, a few days before the end of 2026. With
 * `sessionStorage.clock = "still"` it stays, and no new events come.
 */
export const serverNow = () =>
  globalThis.sessionStorage?.getItem("clock") === "still"
    ? NOW
    : NOW + (Date.now() - opened);

const places: Record<string, string> = {
  "Ana Costa": "Verona, Safari",
  "Jonas Weber": "Frankfurt, Edge",
  "Lena Vogt": "Frankfurt, Chrome",
  "Mei Tanaka": "Osaka, Chrome",
  "Omar Haddad": "Casablanca, Firefox",
  "Priya Raman": "Chennai, Chrome",
  "Samuel Okafor": "Lagos, Chrome",
};
const people = Object.keys(places);
const suppliers = [
  "Rheinwerk Logistik GmbH",
  "+Power Anlagenbau GmbH",
  "Caldwell, Inc.",
  "Osakana Data KK",
  "Banco del Cierzo SA",
];
const roles = ["Viewer", "Editor", "Approver"];
const areas = ["Contracts", "Invoices", "Suppliers", "Payments"];

/** What was written down last, newest first. */
const recent: [string, Draft][] = [
  [
    "2026-12-24T08:41:05Z",
    {
      who: "Priya Raman",
      verb: "approved",
      what: "Caldwell, Inc.",
      rest: "version 3",
      code: "contract.approve",
      changes: [["State", "In review", "Approved"]],
    },
  ],
  [
    "2026-12-24T08:41:04Z",
    {
      who: "Omar Haddad",
      verb: "tried to export",
      what: "Payments",
      refused: true,
      code: "payment.export",
    },
  ],
  [
    "2026-12-24T08:41:03Z",
    {
      who: "ERP sync",
      verb: "changed",
      what: "214 invoices",
      from: "Automatic",
      code: "invoice.update",
    },
  ],
  [
    "2026-12-24T08:31:12Z",
    {
      who: "Lena Vogt",
      verb: "gave",
      what: "Ana Costa",
      rest: "the role Viewer in Contracts until January 23",
      kind: "access",
      code: "iam.role.grant",
      changes: [
        ["Role in Contracts", "None", "Viewer"],
        ["Until", "None", "January 23, 2027"],
      ],
    },
  ],
  [
    "2026-12-24T08:14:40Z",
    {
      who: "Omar Haddad",
      verb: "tried to delete",
      what: "Contracts",
      refused: true,
      code: "contracts.delete",
    },
  ],
  [
    "2026-12-24T07:51:03Z",
    {
      who: "GitHub",
      verb: "reported",
      what: "the key Billing export",
      rest: "as public",
      kind: "keys",
      from: "Automatic",
      code: "iam.key.leak",
    },
  ],
  [
    "2026-12-24T07:20:55Z",
    {
      who: "Jonas Weber",
      verb: "changed",
      what: "Rheinwerk Logistik GmbH",
      code: "supplier.update",
      changes: [["Bank account", "DE89 … 3000", "DE12 … 7741"]],
    },
  ],
  [
    "2026-12-23T17:02:31Z",
    {
      who: "Samuel Okafor",
      verb: "changed",
      what: "the role Finance editor",
      rest: "for 47 people",
      kind: "access",
      code: "iam.role.update",
      changes: [
        ["Release payments", "Off", "On"],
        ["Approve invoices", "On", "Off"],
      ],
    },
  ],
  [
    "2026-12-23T15:40:09Z",
    {
      who: "Mei Tanaka",
      verb: "exported",
      what: "1,240 invoices",
      rest: "as CSV",
      code: "invoice.export",
    },
  ],
  [
    "2026-12-23T10:05:47Z",
    {
      who: "Lena Vogt",
      verb: "removed",
      what: "Omar Haddad",
      rest: "from Finance",
      kind: "access",
      code: "iam.group.remove",
      changes: [["Teams", "Finance, Reports", "Reports"]],
    },
  ],
  [
    "2026-12-22T22:58:00Z",
    {
      who: "ERP sync",
      verb: "tried to sign in",
      what: "14 times",
      kind: "access",
      refused: true,
      from: "10.20.4.12",
      code: "iam.login.fail",
    },
  ],
  [
    "2026-12-22T13:12:20Z",
    {
      who: "Ana Costa",
      verb: "signed",
      what: "Caldwell, Inc.",
      rest: "version 2",
      code: "contract.sign",
      changes: [["State", "Waits for signature", "Signed"]],
    },
  ],
];

/** The ordinary days before, always the same ones. */
function older(): [string, Draft][] {
  let seed = 7;
  const next = (length: number) => {
    seed = (seed * 48_271) % 2_147_483_647;
    return seed % length;
  };
  const drafts = [
    (who: string): Draft => {
      const supplier = suppliers[next(suppliers.length)];
      const days = [14, 30, 60][next(3)];
      return {
        who,
        verb: "changed",
        what: supplier,
        code: "supplier.update",
        changes: [["Pays after", `${days} days`, `${days + 15} days`]],
      };
    },
    (who: string): Draft => ({
      who,
      verb: "exported",
      what: `${120 + next(900)} invoices`,
      rest: "as CSV",
      code: "invoice.export",
    }),
    (who: string): Draft => {
      const role = next(2);
      const other = people.filter((name) => name !== who)[
        next(people.length - 1)
      ];
      return {
        who,
        verb: "gave",
        what: other,
        rest: `the role ${roles[role + 1]} in ${areas[next(areas.length)]}`,
        kind: "access",
        code: "iam.role.grant",
        changes: [["Role", roles[role], roles[role + 1]]],
      };
    },
    (who: string): Draft => ({
      who,
      verb: "tried to open",
      what: areas[next(areas.length)],
      refused: true,
      code: "area.read",
    }),
    (who: string): Draft => ({
      who,
      verb: "signed",
      what: suppliers[next(suppliers.length)],
      rest: `version ${1 + next(4)}`,
      code: "contract.sign",
      changes: [["State", "Waits for signature", "Signed"]],
    }),
    (who: string): Draft => ({
      who,
      verb: "created",
      what: `the key Report ${1 + next(40)}`,
      kind: "keys",
      code: "iam.key.create",
    }),
  ];
  return Array.from({ length: 1290 }, (_, i) => {
    const day = Date.parse("2026-12-22T06:00:00Z") - Math.floor(i / 7) * DAY;
    const at = day + (7 - (i % 7)) * 4_500_000 - next(3_600_000);
    return [
      new Date(at).toISOString(),
      drafts[next(drafts.length)](people[next(people.length)]),
    ];
  });
}

const events = [...recent, ...older()]
  .sort(([a], [b]) => Date.parse(b) - Date.parse(a))
  .map(([at, draft], i, all): AuditEvent => ({
    id: `e${all.length - i}`,
    at: new Date(at).toISOString(),
    rest: "",
    kind: "data",
    refused: false,
    from: places[draft.who],
    changes: [],
    ...draft,
  }));

/** Whole sentence, such as "Lena Vogt removed Omar Haddad from Finance". */
export const sentence = ({ who, verb, what, rest }: AuditEvent) =>
  [who, verb, what, rest].filter(Boolean).join(" ");

// The server keeps 180 days.
const kept = () =>
  events.filter(({ at }) => {
    const time = Date.parse(at);
    return time <= serverNow() && time > serverNow() - 180 * DAY;
  });

function find({ q, kinds, from, to }: EventQuery) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const topics = kinds.filter((kind) => kind !== "refused");
  return kept().filter((event) => {
    const time = Date.parse(event.at);
    if (time < from || time > to) return false;
    if (kinds.includes("refused") && !event.refused) return false;
    if (topics.length > 0 && !topics.includes(event.kind)) return false;
    const text = `${sentence(event)} ${event.from} ${event.code}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

/**
 * Fails without a network, as your requests do. For a slow answer, run
 * `sessionStorage.delay = 3000` in the console.
 */
async function answer<T>(value: () => T): Promise<T> {
  await new Promise((resolve) => {
    setTimeout(resolve, Number(sessionStorage.getItem("delay") ?? 200));
  });
  if (!navigator.onLine) throw new Error("No network");
  return value();
}

/** One page of events, and how many there are on all of them. */
export const fetchEvents = (query: EventQuery) =>
  answer(() => {
    const found = find(query);
    if (query.oldestFirst) found.reverse();
    const { page = 1, pageSize = found.length } = query;
    return {
      total: found.length,
      events: found.slice((page - 1) * pageSize, page * pageSize),
    };
  });

export const countEvents = (query: EventQuery) =>
  answer(() => find(query).length);

/** Nothing for an event that is too old, or never was. */
export const fetchEvent = (id: string) =>
  answer(() => kept().find((event) => event.id === id));
