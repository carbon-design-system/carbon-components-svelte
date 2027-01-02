// The variables and the server for the example of "Names and values".

export interface Variable {
  /** `null` for a secret: the server only says that there is one. */
  value: string | null;
  isSecret: boolean;
  note: string;
  by: string;
  /** When it was saved last, in UTC. */
  at: string;
}

export interface Edit {
  name: string;
  /** The `at` of the variable this edit started from. */
  from?: string;
  isSecret: boolean;
  /** What is new. Without it, the variable goes. */
  fields?: { value?: string | null; note?: string };
}

/** What the server keeps. */
interface Stored extends Variable {
  value: string;
  valueAt: string;
  noteAt: string;
}

const ANA = "Ana Silva";
const MEI = "Mei Tanaka";
const TOM = "Tom Okafor";

const brokers = Array.from(
  { length: 6 },
  (_, i) => `kafka-${i + 1}.eu-central.lanternfield.example:9093`,
).join(",");

const signingKey = `-----BEGIN DEMO KEY-----
bm90LWEtcmVhbC1rZXk6b25seS1mb3ItdGhpcy1leGFtcGxl
-----END DEMO KEY-----`;

const seed: [string, string, string, string, string, "secret"?][] = [
  ["BILLING_RUN_HOUR", "4", "UTC", ANA, "2026-09-02"],
  ["DATABASE_URL", "postgres://demo", "", TOM, "2026-06-18", "secret"],
  ["EXPORT_BUCKET", "lanternfield-invoices-eu", "", TOM, "2026-06-18"],
  [
    "KAFKA_BROKERS",
    brokers,
    "All six, or a move loses messages",
    TOM,
    "2026-10-07",
  ],
  ["LOG_LEVEL", "info", "", ANA, "2026-12-11"],
  [
    "METER_API_TOKEN",
    "demo-meter-81f2",
    "Ends on March 1",
    MEI,
    "2026-09-01",
    "secret",
  ],
  [
    "METER_API_URL",
    "https://meters.lanternfield.example/v3",
    "",
    MEI,
    "2026-09-01",
  ],
  ["PDF_WORKERS", "4", "One for each core", TOM, "2026-11-19"],
  ["RETRY_LIMIT", "5", "", ANA, "2026-08-25"],
  [
    "SIGNING_KEY",
    signingKey,
    "Signs each invoice",
    MEI,
    "2026-07-30",
    "secret",
  ],
  ["SMTP_HOST", "mail.lanternfield.example", "", TOM, "2026-06-18"],
  ["SMTP_PASSWORD", "demo-mail-5c0d", "", TOM, "2026-06-18", "secret"],
  [
    "TARIFF_CACHE_SECONDS",
    "900",
    "Tariffs change once a day",
    ANA,
    "2026-12-11",
  ],
  ["TZ", "Europe/Berlin", "", TOM, "2026-06-18"],
];

const services = new Map<string, Map<string, Stored>>([
  [
    "meter-billing",
    new Map(
      seed.map(([name, value, note, by, day, secret]) => {
        const at = `${day}T09:00:00.000Z`;
        const isSecret = secret !== undefined;
        return [
          name,
          { value, note, by, at, valueAt: at, noteAt: at, isSecret },
        ];
      }),
    ),
  ],
]);

function variablesOf(service: string) {
  const known = services.get(service);
  if (known) return known;
  const none = new Map<string, Stored>();
  services.set(service, none);
  return none;
}

const list = (service: string): Record<string, Variable> =>
  Object.fromEntries(
    [...variablesOf(service)].map(
      ([name, { value, isSecret, note, by, at }]) => [
        name,
        { value: isSecret ? null : value, isSecret, note, by, at },
      ],
    ),
  );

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

/** All variables. A secret comes without its value. */
export const fetchVariables = (service: string) =>
  answer(() => {
    const answered = list(service);
    // Mei saves while you read.
    const limit = variablesOf(service).get("RETRY_LIMIT");
    if (limit?.value === "5") {
      const at = new Date().toISOString();
      Object.assign(limit, { value: "8", by: MEI, at, valueAt: at });
    }
    return answered;
  });

/** One secret, for somebody who asks to see it. Log who did. */
export const fetchSecret = (service: string, name: string) =>
  answer(() => variablesOf(service).get(name)?.value ?? "");

/**
 * Saves all edits or none. `clashes` names the variables where somebody else
 * saved the same field since the edit started.
 */
export const saveVariables = (service: string, edits: Edit[]) =>
  answer(() => {
    const stored = variablesOf(service);
    const clashes = edits
      .filter(({ name, from = "", fields }) => {
        const now = stored.get(name);
        if (!now) return false;
        if (!fields) return now.at > from;
        return (
          (fields.value !== undefined && now.valueAt > from) ||
          (fields.note !== undefined && now.noteAt > from)
        );
      })
      .map(({ name }) => name);
    if (clashes.length > 0) return { clashes, variables: list(service) };

    const at = new Date().toISOString();
    for (const { name, isSecret, fields } of edits) {
      if (!fields) {
        stored.delete(name);
        continue;
      }
      const now = stored.get(name);
      stored.set(name, {
        value: fields.value ?? now?.value ?? "",
        valueAt: typeof fields.value === "string" ? at : (now?.valueAt ?? at),
        note: fields.note ?? now?.note ?? "",
        noteAt: fields.note === undefined ? (now?.noteAt ?? at) : at,
        isSecret,
        by: "You",
        at,
      });
    }
    return { clashes, variables: list(service) };
  });
