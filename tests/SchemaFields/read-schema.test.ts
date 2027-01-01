import { get } from "svelte/store";
import { createForm } from "../../src/Form/create-form.js";
import {
  readSchema,
  type ReadSchemaOptions,
} from "../../src/SchemaFields/read-schema.js";
import { saved, settings, source } from "./source.js";

type Properties = Record<string, unknown>;

const object = (properties: Properties, required: string[] = []) => ({
  type: "object",
  properties,
  required,
});
const text = { type: "string" };

/** The form a page would make of a schema. */
function open(schema: object, options?: ReadSchemaOptions, data?: unknown) {
  const read = readSchema(schema, options);
  const form = createForm({
    ...read.options,
    initialValues: read.toValues(data),
  });
  return {
    ...read,
    form,
    sent: () => read.toData(get(form.values)),
    async messages() {
      await form.validate();
      return Object.fromEntries(
        get(form.errorList).map(({ name, message }) => [name, message]),
      );
    },
  };
}

describe("readSchema", () => {
  it("starts with the defaults of the schema, and sends nothing that is empty", () => {
    const { sent, unsupported } = open(source, settings);
    expect(unsupported).toEqual([]);
    expect(sent()).toEqual({
      "source.type": "database",
      connection: { port: 5432, tls: true },
      tables: [{ load: "all" }],
      schedule: { every: "1h", now: true },
    });
  });

  it("gives saved data back as it was", () => {
    const { sent, form } = open(source, settings, saved);
    expect(sent()).toEqual(saved);
    expect(get(form.dirty)).toBe(false);
  });

  it("names the field and its row in the messages", async () => {
    const { form, messages } = open(source, settings);
    form.setValue("connection.host", "Ledger DB");
    form.setValue("connection.port", 543200);
    form.setValue("tables.0.table", "bookings");
    form.add("tables", { table: "", load: "new", column: "" });
    form.setValue("schedule.mail", ["data@meridian.example", "data"]);
    expect(await messages()).toEqual({
      name: "Enter a value for Name.",
      "connection.host": "Enter Host like db1.example.com.",
      "connection.port": "Port must be 1 to 65535.",
      "connection.database": "Enter a value for Database.",
      "connection.user": "Enter a value for User.",
      "connection.password": "Enter a value for Password.",
      "tables.1.table": "Enter a value for Table in row 2.",
      "schedule.mail": "data doesn't have the right format.",
    });
  });

  it("asks only for the fields of the kind that is chosen", async () => {
    const { form, sent, messages } = open(source, settings);
    form.setValue("source_type", "http");
    expect(Object.keys(await messages())).toEqual([
      "name",
      "connection.url",
      "connection.token",
    ]);
    form.setValue("connection.url", "https://api.example.com/v2");
    expect(sent()).toMatchObject({
      "source.type": "http",
      connection: { url: "https://api.example.com/v2" },
    });
    expect(sent()).not.toHaveProperty("tables");
    expect(sent().connection).not.toHaveProperty("port");
  });

  it("starts a list with the rows of its default", () => {
    const list = { type: "array", items: object({ a: text, b: text }, ["a"]) };
    const rows = [{ a: "1" }, { a: "2", b: "3" }];
    const { sent } = open(object({ list: { ...list, default: rows } }));
    expect(sent()).toEqual({ list: rows });
  });

  it("keeps what is equal in two kinds, and each kind's own default", () => {
    const { form, pathOf } = open(source, settings);
    form.setValue("connection.host", "db1.example.com");
    form.setValue("source_type", "sftp");
    const values = get(form.values);
    expect(values.connection.host).toBe("db1.example.com");
    const path = pathOf("connection.port", values) ?? "";
    expect(get(form.field(path)).value).toBe(22);
    expect(pathOf("connection.port")).toBe("connection.port");
  });

  describe("keys without a field", () => {
    const data = {
      ...saved,
      owner: "ana",
      connection: { ...saved.connection, pool: 4 },
      tables: [
        { table: "bookings", load: "new", since: "2026-01-01" },
        { table: "accounts", load: "all", since: "2026-02-01" },
      ],
    };

    it("go back with their object", () => {
      const { sent, form } = open(source, settings, data);
      expect(sent()).toEqual(data);
      form.move("tables", 1, 0);
      expect(sent().tables).toEqual([data.tables[1], data.tables[0]]);
      form.remove("tables", 0);
      expect(sent().tables).toEqual([data.tables[0]]);
    });

    it("stay with the kind they came with", () => {
      const { sent, form } = open(source, settings, data);
      form.setValue("source_type", "sftp");
      expect(sent()).not.toHaveProperty("owner");
      expect(sent().connection).not.toHaveProperty("pool");
      form.setValue("source_type", "database");
      expect(sent()).toEqual(data);
    });

    it("don't bring back a value that was emptied", () => {
      const { sent, form } = open(source, settings, data);
      form.setValue("connection.tls", false);
      form.setValue("schedule.mail", []);
      expect(sent().connection.tls).toBe(false);
      expect(sent().schedule).not.toHaveProperty("mail");
    });

    it("come from the newest data in a draft", () => {
      const { form, sent, toValues } = open(source, settings);
      const draft = { ...data, name: "Ledger 2" };
      const now = {
        ...data,
        owner: "bo",
        connection: { ...data.connection, user: "writer" },
      };
      form.reset(toValues(draft));
      form.accept(toValues(data));
      expect(form.merge(toValues(now))).toEqual([]);
      expect(sent()).toEqual({ ...now, name: "Ledger 2" });
      expect(get(form.changes).map(({ name }) => name)).toEqual(["name"]);
    });
  });

  it("sends null only where the schema requires the key", () => {
    const nullable = { type: ["string", "null"] };
    const schema = object(
      {
        a: nullable,
        b: nullable,
        c: { anyOf: [text, { type: "null" }] },
        d: { enum: ["x", null] },
      },
      ["a", "c", "d"],
    );
    const empty = { a: null, c: null, d: null };
    const { sent, form, options } = open(schema, {}, { ...empty, b: null });
    expect(options.required).toEqual({});
    expect(sent()).toEqual(empty);
    form.setValue("a", "1");
    form.setValue("d", "x");
    expect(sent()).toEqual({ a: "1", c: null, d: "x" });
  });

  it("leaves out an optional group until something is in it", async () => {
    const schema = object({
      proxy: object({ host: text, port: { type: "integer", default: 80 } }, [
        "host",
        "port",
      ]),
    });
    const { sent, form, messages } = open(schema);
    expect(sent()).toEqual({});
    expect(await messages()).toEqual({});
    form.setValue("proxy.port", 81);
    expect(await messages()).toEqual({
      "proxy.host": "Enter a value for host.",
    });
  });

  it("keeps a group that was in the data, with its keys", async () => {
    const schema = object({ proxy: object({ host: text }, ["host"]) });
    const data = { proxy: { host: "a", mode: "auto" } };
    const { sent, form, messages } = open(schema, {}, data);
    form.setValue("proxy.host", "");
    expect(sent()).toEqual({ proxy: { mode: "auto" } });
    expect(await messages()).toEqual({
      "proxy.host": "Enter a value for host.",
    });
  });

  it("takes names that a form can't have", () => {
    const schema = object(
      { "a.b": text, a_b: text, "0": text, "first name": text },
      ["a.b", "first name"],
    );
    const data = { "a.b": "1", a_b: "2", "0": "3", "first name": "4" };
    const { sent, form, pathOf, toErrors } = open(schema, {}, data);
    expect(sent()).toEqual(data);
    form.setErrors(toErrors({ "a.b": "Taken.", "first name": "Taken too." }));
    expect(get(form.errors)).toEqual({
      [pathOf("a.b") ?? ""]: "Taken.",
      first_name: "Taken too.",
    });
  });

  it("reports two fields with one name", () => {
    const { unsupported } = readSchema(
      object({ "a.b": text, a: object({ b: text }) }, ["a.b"]),
    );
    expect(unsupported).toEqual([
      { name: "a.b", keyword: "properties", required: false },
    ]);
  });

  it("finds the field of a server's message, also in a row and in one kind", () => {
    const { toErrors, form } = open(source, settings);
    form.setValue("source_type", "sftp");
    const errors = {
      "connection.port": "Closed.",
      "files.1.folder": "Not there.",
      quota: "Full.",
    };
    const found = toErrors(errors, get(form.values));
    form.setErrors(found);
    expect(Object.keys(found)).toEqual([
      "connection.port_",
      "files.1.folder",
      "quota",
    ]);
  });

  describe("what it can't read", () => {
    it.each<[string, unknown, string]>([
      ["an unknown format", { type: "string", format: "ipv4" }, "format"],
      [
        "a pattern of another language",
        { type: "string", pattern: "(?i)a" },
        "pattern",
      ],
      ["steps", { type: "number", multipleOf: 0.5 }, "multipleOf"],
      [
        "a limit that isn't included",
        { type: "number", exclusiveMinimum: 0 },
        "exclusiveMinimum",
      ],
      [
        "a default for a whole object",
        { ...object({ b: text }), default: { b: "1" } },
        "default",
      ],
      [
        "a keyword nobody knows",
        { type: "string", contentEncoding: "base64" },
        "contentEncoding",
      ],
    ])("reports %s and draws the field", (_, schema, keyword) => {
      const { unsupported, fields } = readSchema(object({ a: schema }));
      expect(unsupported).toEqual([{ name: "a", keyword, required: false }]);
      expect(fields.nodes).toHaveLength(1);
    });

    it.each<[string, unknown, string]>([
      ["two types", { type: ["string", "number"] }, "type"],
      ["an inner oneOf", { oneOf: [object({}), text] }, "oneOf"],
      ["a remote $ref", { $ref: "https://example.com/a.json" }, "$ref"],
      ["a $ref to itself", { $ref: "#/properties/a" }, "$ref"],
      [
        "an allOf that clashes",
        { allOf: [{ type: "string" }, { type: "number" }] },
        "allOf",
      ],
      ["a list of lists", { type: "array", items: { type: "array" } }, "items"],
    ])("reports %s and leaves the field out", (_, schema, keyword) => {
      const { unsupported, fields, toData, toValues } = readSchema(
        object({ a: schema }, ["a"]),
      );
      expect(unsupported).toEqual([{ name: "a", keyword, required: true }]);
      expect(fields.nodes).toHaveLength(0);
      expect(toData(toValues({ a: 1 }))).toEqual({ a: 1 });
    });
  });

  it("follows a local $ref, its own title first, and joins an allOf", async () => {
    const schema = {
      $defs: {
        "a/b": { type: "string", title: "Code", maxLength: 2 },
        base: object({ id: { $ref: "#/$defs/a~1b", title: "Own" } }, ["id"]),
      },
      allOf: [{ $ref: "#/$defs/base" }, object({ note: text }, ["note"])],
    };
    const { form, messages, unsupported } = open(schema);
    expect(unsupported).toEqual([]);
    form.setValue("id", "👍👍");
    expect(await messages()).toEqual({ note: "Enter a value for note." });
    form.setValue("id", "abc");
    expect(await messages()).toMatchObject({
      id: "Own can have up to 2 characters.",
    });
  });

  it("takes `false` and an empty list as an answer, but not for a consent", async () => {
    const schema = object(
      {
        news: { type: "boolean" },
        tags: { type: "array", items: text },
        terms: { type: "boolean", const: true, title: "the terms" },
        version: { const: 3 },
      },
      ["news", "tags", "terms", "version"],
    );
    const { sent, messages, form } = open(schema);
    expect(await messages()).toEqual({ terms: "Check the terms." });
    form.setValue("terms", true);
    expect(await messages()).toEqual({});
    expect(sent()).toEqual({ news: false, tags: [], terms: true, version: 3 });
  });

  it("asks for a row, and names it in a stack", async () => {
    const person = object({ name: text, a: text, b: text, c: text }, ["name"]);
    const schema = object(
      {
        people: {
          type: "array",
          minItems: 1,
          items: { ...person, title: "Person" },
        },
      },
      ["people"],
    );
    const { form, messages } = open(schema);
    expect(await messages()).toEqual({
      "people.0.name": "Enter a value for name in Person 1.",
    });
    form.remove("people", 0);
    expect(await messages()).toEqual({ people: "Add at least one person." });
  });

  it("takes words for all fields, and for one", async () => {
    const { messages } = open(
      object({ a: text, b: text, c: text }, ["a", "b", "c"]),
      {
        requiredText: (label) => `${label} fehlt.`,
        ui: {
          b: { labelText: "Bank", requiredText: (label) => `Und ${label}?` },
          c: { requiredText: "C!" },
        },
      },
    );
    expect(await messages()).toEqual({
      a: "a fehlt.",
      b: "Und Bank?",
      c: "C!",
    });
  });
});
