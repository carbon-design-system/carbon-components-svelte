// @vitest-environment node
import { withChanges } from "../../src/DataTable/row-edit.js";

describe("withChanges", () => {
  it("puts the value of a nested key where the row has it", () => {
    const row = { id: "a", contact: { phone: "123", city: "Oslo" } };
    expect(withChanges(row, { "contact.phone": "" })).toEqual({
      id: "a",
      contact: { phone: "", city: "Oslo" },
    });
    expect(row.contact.phone).toBe("123");
  });

  it("keeps a key that has a dot in its name", () => {
    const row = { id: "a", "contact.phone": "123" };
    expect(withChanges(row, { "contact.phone": "" })).toEqual({
      id: "a",
      "contact.phone": "",
    });
  });

  it("makes the parents that the row doesn't have", () => {
    const row: Record<string, unknown> = { id: "a" };
    expect(withChanges(row, { "contact.phone": "123" })).toEqual({
      id: "a",
      contact: { phone: "123" },
    });
  });
});
