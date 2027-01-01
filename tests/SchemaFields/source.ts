import type { ReadSchemaOptions } from "../../src/SchemaFields/read-schema.js";

const host = {
  type: "string",
  title: "Host",
  pattern: "^[a-z0-9.-]+$",
  examples: ["db1.example.com"],
};

const port = (value: number) => ({
  type: "integer",
  title: "Port",
  minimum: 1,
  maximum: 65535,
  default: value,
});

/** What a server answers for "Connect a source". */
export const source = {
  type: "object",
  title: "Source",
  required: ["name", "source.type", "schedule"],
  properties: {
    name: {
      type: "string",
      title: "Name",
      description: "As it appears in reports",
      maxLength: 40,
    },
    "source.type": { title: "Type", default: "database" },
    schedule: {
      type: "object",
      title: "Schedule",
      required: ["every"],
      properties: {
        every: {
          title: "Run every",
          default: "1h",
          oneOf: [
            { const: "15m", title: "15 minutes" },
            { const: "1h", title: "Hour" },
            { const: "6h", title: "6 hours" },
            { const: "1d", title: "Day" },
          ],
        },
        skip: {
          type: "array",
          title: "Don't run on",
          uniqueItems: true,
          items: {
            oneOf: [
              { const: "weekend", title: "Weekends" },
              { const: "holiday", title: "Bank holidays" },
            ],
          },
        },
        mail: {
          type: "array",
          title: "Email when a run fails",
          items: { type: "string", format: "email" },
        },
        now: { type: "boolean", title: "Run once now", default: true },
      },
    },
  },
  oneOf: [
    {
      title: "Database",
      required: ["connection", "tables"],
      properties: {
        "source.type": { const: "database" },
        connection: {
          type: "object",
          title: "Connection",
          required: ["host", "port", "database", "user", "password"],
          properties: {
            host,
            port: port(5432),
            database: { type: "string", title: "Database" },
            user: { type: "string", title: "User" },
            password: { type: "string", title: "Password", format: "password" },
            tls: {
              type: "boolean",
              title: "Encrypt the connection",
              default: true,
            },
          },
        },
        tables: {
          type: "array",
          title: "Tables",
          minItems: 1,
          items: {
            type: "object",
            title: "Table",
            required: ["table", "load"],
            properties: {
              table: { type: "string", title: "Table" },
              load: {
                title: "Load",
                default: "all",
                oneOf: [
                  { const: "all", title: "Whole table" },
                  { const: "new", title: "New rows" },
                ],
              },
              column: { type: "string", title: "Time column" },
            },
          },
        },
      },
    },
    {
      title: "SFTP",
      required: ["connection", "files"],
      properties: {
        "source.type": { const: "sftp" },
        connection: {
          type: "object",
          title: "Connection",
          required: ["host", "port", "user", "key"],
          properties: {
            host,
            port: port(22),
            user: { type: "string", title: "User" },
            key: { type: "string", title: "Private key" },
          },
        },
        files: {
          type: "array",
          title: "Files",
          minItems: 1,
          items: {
            type: "object",
            title: "Folder",
            required: ["folder", "format"],
            properties: {
              folder: { type: "string", title: "Folder" },
              format: {
                title: "Format",
                default: "CSV",
                enum: ["CSV", "JSON", "Parquet"],
              },
            },
          },
        },
      },
    },
    {
      title: "HTTP API",
      required: ["connection"],
      properties: {
        "source.type": { const: "http" },
        connection: {
          type: "object",
          title: "Connection",
          required: ["url", "token"],
          properties: {
            url: {
              type: "string",
              title: "Address",
              format: "uri",
              examples: ["https://api.example.com/v2"],
            },
            token: { type: "string", title: "Token", format: "password" },
            paths: {
              type: "array",
              title: "Paths",
              items: { type: "string" },
            },
          },
        },
      },
    },
  ],
};

export const settings: ReadSchemaOptions = {
  ui: {
    "connection.key": { widget: "textarea", helperText: "OpenSSH format" },
    "connection.paths": { helperText: "Empty loads every path" },
  },
  rows: [
    { names: ["connection.host", "connection.port"], columns: [3, 1] },
    ["connection.user", "connection.password"],
  ],
};

export const saved = {
  name: "Ledger",
  "source.type": "database",
  connection: {
    host: "ledger-db.meridian.example",
    port: 5432,
    database: "ledger",
    user: "reader",
    password: "not-a-real-one",
    tls: true,
  },
  tables: [
    { table: "bookings", load: "new", column: "booked_at" },
    { table: "accounts", load: "all" },
  ],
  schedule: {
    every: "1h",
    skip: ["weekend"],
    mail: ["data@meridian.example"],
    now: true,
  },
};
