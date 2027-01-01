import { get } from "svelte/store";
import { createForm } from "../../src/Form/create-form.js";

const settings = () => ({
  name: "Billing Europe",
  keep: 90,
  address: { city: "Berlin", zip: "10115" },
});

const flush = () => vi.advanceTimersByTimeAsync(0);

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("createForm values and changes", () => {
  it("writes a field as `bind:value={$name.value}` does, and tells every subscriber", () => {
    const form = createForm({ initialValues: settings() });
    const name = form.field("name");
    const seen: string[] = [];
    name.subscribe((state) => seen.push(state.value));
    let state = get(name);
    name.subscribe((next) => {
      state = next;
    });

    // Svelte writes to the object it got before it calls `set`.
    state.value = "Billing";
    name.set(state);

    expect(seen).toEqual(["Billing Europe", "Billing"]);
    expect(get(form.values).name).toBe("Billing");
  });

  it("wakes only the field that changed", () => {
    const form = createForm({ initialValues: settings() });
    const keep = vi.fn();
    form.field("keep").subscribe(keep);
    keep.mockClear();
    form.setValue("name", "A");
    expect(keep).not.toHaveBeenCalled();
  });

  it("lists changes by name, and a value typed back is no change", () => {
    const form = createForm({ initialValues: settings() });
    form.setValue("name", "A");
    form.setValue("address.city", "Bonn");
    expect(get(form.changes)).toEqual([
      { name: "name", saved: "Billing Europe", value: "A" },
      { name: "address.city", saved: "Berlin", value: "Bonn" },
    ]);
    expect(get(form.field("name")).changed).toBe(true);

    form.setValue("name", "Billing Europe");
    form.undo("address.city");
    expect(get(form.changes)).toEqual([]);
    expect(get(form.dirty)).toBe(false);
  });

  it("does not call an unset field that was cleared a change", () => {
    const form = createForm<{ note?: string }>({ initialValues: {} });
    form.setValue("note", "x");
    expect(get(form.dirty)).toBe(true);
    form.setValue("note", "");
    expect(get(form.dirty)).toBe(false);
  });

  it("accepts the current values as the saved ones, and resets to them", () => {
    const form = createForm({ initialValues: settings() });
    form.setValue("keep", 30);
    form.accept();
    expect(get(form.dirty)).toBe(false);
    form.setValue("keep", 10);
    form.reset();
    expect(get(form.values).keep).toBe(30);
  });

  it("merges what somebody else saved and names the clashes", () => {
    const form = createForm({ initialValues: settings() });
    form.setValue("name", "Mine");
    form.setValue("address.city", "Bonn");
    const clashes = form.merge({
      name: "Theirs",
      keep: 60,
      address: { city: "Berlin", zip: "53111" },
    });

    expect(clashes).toEqual(["name"]);
    expect(get(form.values)).toEqual({
      name: "Mine",
      keep: 60,
      address: { city: "Bonn", zip: "53111" },
    });
    expect(get(form.changes)).toEqual([
      { name: "name", saved: "Theirs", value: "Mine" },
      { name: "address.city", saved: "Berlin", value: "Bonn" },
    ]);
  });

  describe("merge with what a form keeps under a symbol", () => {
    const EXTRA = Symbol("extra");
    const stored = (rev: number) => ({
      host: "a",
      [EXTRA]: rev,
      auth: { user: "u", [EXTRA]: rev },
      tables: [{ name: "t1", [EXTRA]: rev }],
    });

    it("takes the newer one, at the root, in a group and in an untouched list", () => {
      const form = createForm({ initialValues: stored(1) });
      form.setValue("auth.user", "mine");
      expect(form.merge(stored(2))).toEqual([]);
      const values = stored(2);
      values.auth.user = "mine";
      expect(get(form.values)).toEqual(values);
      expect(get(form.changes).map(({ name }) => name)).toEqual(["auth.user"]);
    });

    it("drops one that is gone", () => {
      const form = createForm<Record<string, unknown>>({
        initialValues: stored(1),
      });
      form.merge({ host: "b" });
      expect(EXTRA in get(form.values)).toBe(false);
    });

    it("names a list that both sides changed", () => {
      const form = createForm({ initialValues: stored(1) });
      form.setValue("tables.0.name", "mine");
      expect(form.merge(stored(2))).toEqual(["tables"]);
      expect(get(form.values).tables).toEqual([{ name: "mine", [EXTRA]: 1 }]);
    });

    it("takes theirs when both sides made the same change", () => {
      const form = createForm({ initialValues: stored(1) });
      form.setValue("tables.0.name", "same");
      const theirs = stored(2);
      theirs.tables[0].name = "same";
      expect(form.merge(theirs)).toEqual([]);
      expect(get(form.values).tables).toEqual(theirs.tables);
      expect(get(form.dirty)).toBe(false);
    });
  });
});

describe("createForm errors", () => {
  const create = () =>
    createForm({
      initialValues: { name: "", keep: 90, confirm: 90 },
      required: { name: "Enter a name." },
      rules: {
        name: (v) => (/^[a-z]*$/.test(v) ? "" : "Use lowercase letters."),
        keep: (v) => (v <= 365 ? "" : "Enter 1 to 365 days."),
        confirm: (v, all) => (v === all.keep ? "" : "Enter the same."),
      },
    });

  it("shows nothing while typing, and an error goes once the value is right", async () => {
    const form = create();
    const keep = form.field("keep");
    form.setValue("keep", 900);
    expect(get(keep).error).toBe("");

    await form.validate(["keep"]);
    expect(get(keep).props).toEqual({
      id: `${form.id}-keep`,
      invalid: true,
      invalidText: "Enter 1 to 365 days.",
      required: false,
    });

    form.setValue("keep", 90);
    expect(get(keep).props.invalid).toBe(false);
    form.setValue("keep", 900);
    expect(get(keep).error).toBe("");
  });

  it("clears an error that another field's change makes right", async () => {
    const form = create();
    form.setValue("confirm", 30);
    await form.validate(["confirm"]);
    expect(get(form.errors)).toEqual({ confirm: "Enter the same." });
    form.setValue("keep", 30);
    expect(get(form.errors)).toEqual({});
  });

  it("validates and shows one step", async () => {
    const form = create();
    form.setValue("keep", 900);
    form.setValue("confirm", 900);
    expect(await form.validate(["confirm"])).toBe(true);
    expect(await form.validate(["name"])).toBe(false);
    expect(get(form.errors)).toEqual({ name: "Enter a name." });
  });

  it("lists what the last check found, and only what is still wrong", async () => {
    const form = create();
    form.setValue("keep", 900);
    form.setValue("confirm", 900);
    expect(get(form.errorList)).toEqual([]);
    await form.validate();
    expect(get(form.errorList)).toEqual([
      { name: "name", fieldId: `${form.id}-name`, message: "Enter a name." },
      {
        name: "keep",
        fieldId: `${form.id}-keep`,
        message: "Enter 1 to 365 days.",
      },
    ]);
    form.setValue("name", "a");
    expect(get(form.errorList).map((error) => error.name)).toEqual(["keep"]);
  });

  it("takes a required message from a function", async () => {
    const form = createForm({
      initialValues: { business: false, vat: "" },
      required: { vat: (v) => v.business && "Enter a VAT number." },
    });
    expect(get(form.field("vat")).required).toBe(false);
    expect(await form.validate()).toBe(true);
    form.setValue("business", true);
    expect(get(form.field("vat")).required).toBe(true);
    expect(await form.validate()).toBe(false);
  });

  it("leaves out a field while `when` says so", async () => {
    const send = vi.fn();
    const form = createForm({
      initialValues: { backup: "own", bucket: "" },
      required: { bucket: "Enter a bucket." },
      when: { bucket: (v) => v.backup === "own" },
      submit: send,
    });
    expect(await form.validate()).toBe(false);
    form.setValue("backup", "none");
    expect(get(form.errors)).toEqual({});
    expect(get(form.field("bucket")).visible).toBe(false);
    expect(await form.submit()).toBe(true);
    expect(send.mock.calls[0][0]).toEqual({ backup: "none" });
  });
});

describe("createForm groups", () => {
  const create = () => {
    const check = vi.fn((zip: string) =>
      Promise.resolve(zip === "00000" ? "No such ZIP code." : ""),
    );
    const form = createForm({
      initialValues: settings(),
      required: { name: "Enter a name.", "address.city": "Enter a city." },
      checks: { "address.zip": check },
    });
    return { form, check, address: form.field("address") };
  };

  it("gives a group the messages in it, and tells it only when they change", async () => {
    const { form, address } = create();
    const seen = vi.fn();
    address.subscribe(({ error, errors }) => seen(error, { ...errors }));
    form.setValue("address.city", "");
    form.setValue("name", "");
    seen.mockClear();

    await form.validate();
    expect(seen.mock.calls).toEqual([["", { city: "Enter a city." }]]);
    await form.validate();
    expect(seen).toHaveBeenCalledTimes(1);

    form.setValue("address", { city: "Bonn", zip: "10115" });
    expect(seen).toHaveBeenLastCalledWith("", {});
  });

  it("checks a field when its group is set, if its own value changed", async () => {
    const { form, check, address } = create();
    form.setValue("address", { city: "Bonn", zip: "10115" });
    await vi.advanceTimersByTimeAsync(400);
    expect(check).not.toHaveBeenCalled();

    form.setValue("address", { city: "Bonn", zip: "00000" });
    await vi.advanceTimersByTimeAsync(400);
    expect(check).toHaveBeenCalledTimes(1);
    expect(get(address).errors).toEqual({ zip: "No such ZIP code." });
  });

  it("keeps the server's answer about a field until its own value changes", () => {
    const { form, address } = create();
    form.setErrors({ "address.zip": "Not in Berlin." });
    form.setValue("address", { city: "Bonn", zip: "10115" });
    expect(get(address).errors).toEqual({ zip: "Not in Berlin." });
    form.setValue("address", { city: "Bonn", zip: "53111" });
    expect(get(address).errors).toEqual({});
  });
});

describe("createForm checks on a server", () => {
  const create = () => {
    const calls: Array<{
      value: string;
      signal: AbortSignal;
      answer: (message: string) => void;
      fail: () => void;
    }> = [];
    const submit = vi.fn();
    const form = createForm({
      initialValues: { name: "orders" },
      rules: { name: (v) => (/^[a-z-]*$/.test(v) ? "" : "Use lowercase.") },
      checks: {
        name: (value, { signal }) =>
          new Promise((resolve, reject) => {
            calls.push({
              value,
              signal,
              answer: resolve,
              fail: () => reject(new Error("offline")),
            });
          }),
      },
      submit,
    });
    return { form, calls, submit };
  };

  it("waits for a pause, and an older answer never replaces a newer one", async () => {
    const { form, calls } = create();
    const name = form.field("name");
    form.setValue("name", "tak");
    await vi.advanceTimersByTimeAsync(300);
    form.setValue("name", "taken");
    await vi.advanceTimersByTimeAsync(399);
    expect(calls).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(1);
    expect(calls.map((call) => call.value)).toEqual(["taken"]);
    expect(get(name).checking).toBe(true);

    form.setValue("name", "free");
    expect(calls[0].signal.aborted).toBe(true);
    expect(get(name).checking).toBe(false);
    await vi.advanceTimersByTimeAsync(400);
    calls[1].answer("");
    calls[0].answer("taken is taken.");
    await flush();
    expect(get(name).error).toBe("");
  });

  it("shows the answer until the value changes", async () => {
    const { form, calls } = create();
    form.setValue("name", "taken");
    await vi.advanceTimersByTimeAsync(400);
    calls[0].answer("taken is taken.");
    await flush();
    expect(get(form.errors)).toEqual({ name: "taken is taken." });
    expect(await form.validate()).toBe(false);
    form.setValue("name", "free");
    expect(get(form.errors)).toEqual({});
  });

  it("does not ask about a value that breaks a rule, or the saved one", async () => {
    const { form, calls } = create();
    form.setValue("name", "BAD");
    await vi.advanceTimersByTimeAsync(400);
    form.setValue("name", "orders");
    await vi.advanceTimersByTimeAsync(400);
    expect(calls).toHaveLength(0);
  });

  it("asks at once on submit, and lets the submit decide when it fails", async () => {
    const { form, calls, submit } = create();
    form.setValue("name", "taken");
    const first = form.submit();
    await flush();
    expect(calls).toHaveLength(1);
    expect(submit).not.toHaveBeenCalled();
    calls[0].answer("taken is taken.");
    await flush();
    expect(await first).toBe(false);
    expect(submit).not.toHaveBeenCalled();

    form.setValue("name", "other");
    const second = form.submit();
    await flush();
    calls[1].fail();
    expect(await second).toBe(true);
    expect(get(form.errors)).toEqual({});
  });
});

describe("createForm submit", () => {
  const create = () => {
    let answer: (result?: {
      errors: Record<string, string>;
    }) => void = () => {};
    let fail: (error: Error) => void = () => {};
    const submit = vi.fn(
      (_values: unknown, _context: { signal: AbortSignal }) =>
        new Promise<{ errors: Record<string, string> } | undefined>(
          (resolve, reject) => {
            answer = resolve;
            fail = reject;
          },
        ),
    );
    const form = createForm({ initialValues: settings(), submit });
    return {
      form,
      submit,
      answer: (result?: { errors: Record<string, string> }) => answer(result),
      fail: (error: Error) => fail(error),
    };
  };

  it("sends once, turns slow after 5 seconds, and saves what it sent", async () => {
    const { form, submit, answer } = create();
    form.setValue("keep", 30);
    const first = form.submit();
    await flush();
    expect(get(form.status)).toBe("sending");
    expect(await form.submit()).toBe(false);
    expect(submit).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(5000);
    expect(get(form.status)).toBe("slow");

    form.setValue("name", "Typed while it was sent");
    answer();
    expect(await first).toBe(true);
    expect(get(form.status)).toBe("sent");
    expect(get(form.changes).map((change) => change.name)).toEqual(["name"]);

    form.setValue("keep", 31);
    expect(get(form.status)).toBe("idle");
  });

  it("puts the server's errors on the fields, and asks it again next time", async () => {
    const { form, submit, answer } = create();
    const first = form.submit();
    await flush();
    answer({ errors: { name: "Billing Europe is taken." } });
    await flush();
    expect(await first).toBe(false);
    expect(get(form.status)).toBe("idle");
    expect(get(form.errorList).map((error) => error.message)).toEqual([
      "Billing Europe is taken.",
    ]);

    const second = form.submit();
    await flush();
    expect(submit).toHaveBeenCalledTimes(2);
    answer();
    expect(await second).toBe(true);
  });

  it("keeps the changes when the request fails", async () => {
    const { form, fail } = create();
    form.setValue("keep", 30);
    const result = form.submit();
    await flush();
    fail(new Error("offline"));
    expect(await result).toBe(false);
    expect(get(form.status)).toBe("failed");
    expect(get(form.submitError)).toEqual(new Error("offline"));
    expect(get(form.dirty)).toBe(true);
  });

  it("drops a submit that is running on reset", async () => {
    const { form, submit, answer } = create();
    form.setValue("keep", 30);
    const result = form.submit();
    await flush();
    form.reset();
    expect(submit.mock.calls[0][1].signal.aborted).toBe(true);
    answer();
    expect(await result).toBe(false);
    await vi.advanceTimersByTimeAsync(5000);
    expect(get(form.status)).toBe("idle");
    expect(get(form.values).keep).toBe(90);
  });
});

describe("createForm rows", () => {
  const create = () =>
    createForm({
      initialValues: {
        phones: [{ number: "1" }, { number: "" }, { number: "3" }],
      },
      rules: { phones: (v) => (v.length > 0 ? "" : "Add a phone.") },
      required: { "phones.*.number": "Enter a number." },
    });

  it("moves ids and errors with their row", async () => {
    const form = create();
    const rows = form.rows("phones");
    const [a, b, c] = get(rows);
    await form.validate();
    expect(get(form.errors)).toEqual({ "phones.1.number": "Enter a number." });

    form.move("phones", 1, 0);
    expect(get(rows)).toEqual([b, a, c]);
    expect(get(form.errors)).toEqual({ "phones.0.number": "Enter a number." });

    expect(form.add("phones", { number: "0" }, 0)).toBe(0);
    expect(get(rows).slice(1)).toEqual([b, a, c]);
    expect(get(form.errorList).map((error) => error.name)).toEqual([
      "phones.1.number",
    ]);

    form.remove("phones", 1);
    expect(get(form.errors)).toEqual({});
    expect(get(form.values).phones.map((phone) => phone.number)).toEqual([
      "0",
      "1",
      "3",
    ]);
  });

  it("moves ids and errors with their row when the array is replaced", async () => {
    const form = create();
    const phones = form.field("phones");
    const rows = form.rows("phones");
    const [a, b, c] = get(rows);
    await form.validate();

    const [first, empty, third] = get(phones).value;
    phones.set({ ...get(phones), value: [empty, third] });
    expect(get(rows)).toEqual([b, c]);
    expect(get(form.errors)).toEqual({ "phones.0.number": "Enter a number." });

    phones.set({ ...get(phones), value: [first, empty, third] });
    expect(get(rows).slice(1)).toEqual([b, c]);
    expect(get(rows)[0]).not.toBe(a);
    expect(get(form.errors)).toEqual({ "phones.1.number": "Enter a number." });

    phones.set({ ...get(phones), value: [first, { number: "2" }, third] });
    expect(get(rows).slice(1)).toEqual([b, c]);
    expect(get(form.errors)).toEqual({});
  });

  it("keeps errors in place when two rows are the same object", async () => {
    const blank = { number: "" };
    const form = createForm({
      initialValues: { phones: [blank, blank] },
      required: { "phones.*.number": "Enter a number." },
    });
    const phones = form.field("phones");
    await form.validate();

    phones.set({ ...get(phones), value: [blank, blank, blank] });
    expect(Object.keys(get(form.errors))).toEqual([
      "phones.0.number",
      "phones.1.number",
    ]);
  });

  it("does not hand a field the value of another row in the same flush", async () => {
    const form = create();
    const seen: string[] = [];
    form.field("phones.0.number").subscribe((state) => seen.push(state.value));
    form.move("phones", 0, 2);
    expect(seen).toEqual(["1"]);
    await flush();
    expect(seen).toEqual(["1", ""]);
  });
});
