// @ts-check
import { mistakes } from "../utils/match-words.js";

/**
 * @typedef {import("./people.js").Person} Person
 * @typedef {import("./people.js").Entry} Entry
 */

// Deliberately loose: only the server knows whether an address exists.
const EMAIL = /^[^\s@,;<>()[\]"]+@[^\s@,;<>()[\]"]+\.[^\s@,;<>()[\]"]{2,}$/;
// Keeps quotes and angle brackets whole: `"Lovelace, Ada" <ada@x.com>`.
const PIECES = /(?:"[^"]*"|<[^>]*>|[^,;|/•\t\r\n])+/g;
const SEPARATOR = /[,;|/•\t\r\n]/;
const ANGLE = /^(.*?)\s*<([^<>]+)>/;
const QUOTED = /^"(.*)"$/;
const EDGE_SIGNS = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu;
const SPACE = /\s+/;
const ACCENTS = /\p{M}/gu;

/** The mistakes in an address that still looks like another one. */
const MAX_MISTAKES = 2;

/**
 * @param {string} text
 * @returns {boolean}
 */
export function isEmail(text) {
  return EMAIL.test(text);
}

/**
 * Whether pasted text holds more than one name or address.
 * @param {string} text
 * @returns {boolean}
 */
export function isList(text) {
  const trimmed = text.trim();
  return SEPARATOR.test(trimmed) || trimmed.split("@").length > 2;
}

/**
 * The names and addresses in a text, once each, whatever stands between them.
 * @param {string} text
 * @returns {Entry[]}
 */
export function readEntries(text) {
  /** @type {Map<string, Entry>} */
  const entries = new Map();
  /** @param {Entry} entry */
  function push(entry) {
    const key = fold(entry.email ?? entry.text);
    if (key && !entries.has(key)) entries.set(key, entry);
  }
  for (const piece of text.match(PIECES) ?? []) {
    const trimmed = piece.trim();
    const angle = ANGLE.exec(trimmed);
    if (angle && isEmail(angle[2].trim())) {
      const email = angle[2].trim();
      const name = angle[1].replace(QUOTED, "$1").trim();
      push({ text: email, email, name: name || undefined });
    } else if (trimmed.includes("@")) {
      readWords(trimmed, push);
    } else {
      push({ text: trimmed });
    }
  }
  return [...entries.values()];
}

/**
 * Words before an address are the name of its owner.
 * @param {string} piece
 * @param {(entry: Entry) => void} push
 */
function readWords(piece, push) {
  /** @type {string[]} */
  let words = [];
  for (const token of piece.split(SPACE)) {
    const word = token.replace(EDGE_SIGNS, "");
    if (!word) continue;
    if (word.includes("@")) {
      const name = words.join(" ") || undefined;
      push(isEmail(word) ? { text: word, email: word, name } : { text: word });
      words = [];
    } else {
      words.push(word);
    }
  }
  if (words.length > 0) push({ text: words.join(" ") });
}

/** @param {string} text */
function fold(text) {
  return text.normalize("NFD").replace(ACCENTS, "").trim().toLowerCase();
}

/** @param {Person} person */
export function isGroup(person) {
  return person.type === "group";
}

/** @param {Person} person */
function emailKey(person) {
  return person.email && !isGroup(person)
    ? `email:${person.email.toLowerCase()}`
    : undefined;
}

/** @param {Person} person */
export function personKey(person) {
  return person.invited && person.email
    ? `email:${person.email.toLowerCase()}`
    : `${isGroup(person) ? "group" : "user"}:${person.id}`;
}

/**
 * What a list of people is checked against: a person is in it by id, or by
 * the address, since an invited address can belong to somebody in the list.
 * @param {ReadonlyArray<Person>} people
 * @returns {Set<string>}
 */
export function keysOf(people) {
  /** @type {Set<string>} */
  const keys = new Set();
  for (const person of people) addKeys(keys, person);
  return keys;
}

/**
 * @param {Set<string>} keys
 * @param {Person} person
 */
function addKeys(keys, person) {
  keys.add(personKey(person));
  const email = emailKey(person);
  if (email) keys.add(email);
}

/**
 * @param {Set<string>} keys
 * @param {Person} person
 * @returns {boolean}
 */
export function hasPerson(keys, person) {
  const email = emailKey(person);
  return keys.has(personKey(person)) || (!!email && keys.has(email));
}

/**
 * Splits people into the ones to add, the ones that are there already and
 * the ones over `max`.
 * @param {ReadonlyArray<Person>} current
 * @param {ReadonlyArray<Person>} incoming
 * @param {number} [max]
 */
export function sortIncoming(current, incoming, max = Infinity) {
  const keys = keysOf(current);
  /** @type {{ added: Person[]; duplicates: Person[]; over: Person[] }} */
  const sorted = { added: [], duplicates: [], over: [] };
  for (const person of incoming) {
    if (hasPerson(keys, person)) {
      sorted.duplicates.push(person);
    } else if (current.length + sorted.added.length >= max) {
      sorted.over.push(person);
    } else {
      addKeys(keys, person);
      sorted.added.push(person);
    }
  }
  return sorted;
}

/**
 * Finds the person an entry names: by address, or by a name only one has.
 * @param {ReadonlyArray<Person>} people
 */
export function createDirectory(people) {
  /** @type {Map<string, Person>} */
  const byEmail = new Map();
  /** @type {Map<string, Person | null>} */
  const byName = new Map();
  for (const person of people) {
    if (person.email && !byEmail.has(person.email.toLowerCase())) {
      byEmail.set(person.email.toLowerCase(), person);
    }
    const name = fold(person.name);
    const same = byName.get(name);
    byName.set(
      name,
      same !== undefined && same?.id !== person.id ? null : person,
    );
  }

  return {
    /**
     * @param {Entry} entry
     * @returns {Person | undefined}
     */
    find(entry) {
      return entry.email
        ? byEmail.get(entry.email.toLowerCase())
        : (byName.get(fold(entry.text)) ?? undefined);
    },

    /**
     * The person whose address is closest to a misspelled one.
     * @param {Entry} entry
     * @returns {Person | undefined}
     */
    similar(entry) {
      const text = entry.text.toLowerCase();
      if (text.length < 6 || SPACE.test(text)) return undefined;
      let least = MAX_MISTAKES + 1;
      /** @type {Person | undefined} */
      let closest;
      for (const [email, person] of byEmail) {
        if (Math.abs(email.length - text.length) >= least) continue;
        const count = mistakes(text, email, least - 1);
        if (count < least) {
          least = count;
          closest = person;
        }
      }
      return closest;
    },
  };
}

/**
 * How many people a value stands for: each group counts with its people.
 * @param {ReadonlyArray<Person>} people
 * @returns {number}
 */
export function countPeople(people) {
  let count = 0;
  for (const person of people) {
    count += isGroup(person)
      ? (person.memberCount ?? person.members?.length ?? 1)
      : 1;
  }
  return count;
}
