// @vitest-environment node
import {
  countPeople,
  createDirectory,
  isList,
  type Person,
  readEntries,
  sortIncoming,
} from "carbon-components-svelte/PeoplePicker/people.js";

const ada: Person = { id: 1, name: "Ada Lovelace", email: "ada@x.com" };
const jose: Person = { id: 2, name: "José García", email: "jose@x.com" };
const team: Person = { id: 1, type: "group", name: "Team", memberCount: 61 };

describe("readEntries", () => {
  it.each([
    ["ada@x.com, jose@x.com", ["ada@x.com", "jose@x.com"]],
    [
      "ada@x.com;jose@x.com\nlee@x.com",
      ["ada@x.com", "jose@x.com", "lee@x.com"],
    ],
    [
      "ada@x.com / jose@x.com | lee@x.com",
      ["ada@x.com", "jose@x.com", "lee@x.com"],
    ],
    ["ada@x.com jose@x.com", ["ada@x.com", "jose@x.com"]],
    ["• ada@x.com\n• José García", ["ada@x.com", "José García"]],
    ["ada@x.com, ADA@x.com, ", ["ada@x.com"]],
    ["(ada@x.com).", ["ada@x.com"]],
    ["ada@x, jose@x.com", ["ada@x", "jose@x.com"]],
  ])("reads %j", (text, expected) => {
    expect(readEntries(text).map((entry) => entry.text)).toEqual(expected);
  });

  it("keeps the name that stands before an address", () => {
    expect(
      readEntries('"Lovelace, Ada" <ada@x.com>, José García jose@x.com'),
    ).toEqual([
      { text: "ada@x.com", email: "ada@x.com", name: "Lovelace, Ada" },
      { text: "jose@x.com", email: "jose@x.com", name: "José García" },
    ]);
  });

  it("takes one name or address for typed text, not a list", () => {
    expect(isList("Ada Lovelace")).toBe(false);
    expect(isList("ada@x.com\n")).toBe(false);
    expect(isList("ada@x.com jose@x.com")).toBe(true);
  });
});

describe("createDirectory", () => {
  const directory = createDirectory([ada, jose]);

  it("finds a person by address or by name, without case or accents", () => {
    expect(directory.find({ text: "ADA@x.com", email: "ADA@x.com" })).toBe(ada);
    expect(directory.find({ text: "jose garcia" })).toBe(jose);
  });

  it("doesn't choose between two people with one name", () => {
    const other = { id: 3, name: "Ada Lovelace", email: "ada2@x.com" };
    expect(
      createDirectory([ada, other]).find({ text: "Ada Lovelace" }),
    ).toBeUndefined();
  });

  it("offers the closest address for a misspelled one only", () => {
    const people = createDirectory([
      { id: 1, name: "Aiko Haddad", email: "aiko.haddad@ibm.com" },
      { id: 2, name: "Aiko Hadley", email: "aiko.hadley@ibm.com" },
    ]);
    expect(people.similar({ text: "aiko.hadad@ibm.com" })?.id).toBe(1);
    expect(people.similar({ text: "bob.nobody@ibm.com" })).toBeUndefined();
  });
});

describe("sortIncoming", () => {
  it("keeps a group and a person with one id apart", () => {
    expect(sortIncoming([ada], [team]).added).toEqual([team]);
  });

  it("knows an invited address of somebody in the list", () => {
    const invited = {
      id: "ADA@x.com",
      name: "ADA@x.com",
      email: "ADA@x.com",
      invited: true,
    };
    expect(sortIncoming([ada], [invited])).toEqual({
      added: [],
      duplicates: [invited],
      over: [],
    });
  });

  it("stops at max", () => {
    expect(sortIncoming([ada], [ada, jose, team], 2)).toEqual({
      added: [jose],
      duplicates: [ada],
      over: [team],
    });
  });
});

it("counts a group with its people", () => {
  expect(countPeople([team, ada, jose])).toBe(63);
  expect(countPeople([{ id: 5, type: "group", name: "?" }])).toBe(1);
});
