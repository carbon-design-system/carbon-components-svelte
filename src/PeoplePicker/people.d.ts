export type Person = {
  /** A person and a group may have the same id. */
  id: string | number;
  name: string;
  /** Searched, and the second line without a `description`. */
  email?: string;
  /** Image URL. Without one the avatar shows initials. */
  avatar?: string;
  /** The second line, such as "Engineer, Berlin". Searched too. */
  description?: string;
  type?: "user" | "group";
  /** The number of people in a group. */
  memberCount?: number;
  /** The people in a group, for `groups="expand"`. */
  members?: ReadonlyArray<Person>;
  disabled?: boolean;
  /** Why a disabled person can't be picked, such as "Has access already". */
  disabledReason?: string;
  /** Set on an address that was typed or pasted and isn't in the list. */
  invited?: boolean;
};

/** A name or an address read from pasted text. */
export type Entry = {
  /** The address, or the text without one. */
  text: string;
  email?: string;
  name?: string;
};

export function isEmail(text: string): boolean;

export function isList(text: string): boolean;

export function readEntries(text: string): Entry[];

export function isGroup(person: Person): boolean;

export function personKey(person: Person): string;

export function keysOf(people: ReadonlyArray<Person>): Set<string>;

export function hasPerson(keys: Set<string>, person: Person): boolean;

export function sortIncoming(
  current: ReadonlyArray<Person>,
  incoming: ReadonlyArray<Person>,
  max?: number,
): { added: Person[]; duplicates: Person[]; over: Person[] };

export function createDirectory(people: ReadonlyArray<Person>): {
  find: (entry: Entry) => Person | undefined;
  similar: (entry: Entry) => Person | undefined;
};

/**
 * How many people a value stands for: each group counts with its people. For
 * a button such as "Share with 63".
 */
export function countPeople(people: ReadonlyArray<Person>): number;
