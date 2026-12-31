export type JsonNode = {
  /** The path, so a branch stays open when the data loads again. */
  id: string;
  /** The key and the value, for the search. A branch has its key alone. */
  text: string;
  /** The key, or the index in a list. */
  key: string;
  /** The value as JSON writes it, or how much a branch holds. */
  value: string;
  kind:
    | "string"
    | "number"
    | "boolean"
    | "null"
    | "object"
    | "list"
    | "range"
    | "secret";
  /** The JSONPath, such as `$.shipment.stops[2]`. */
  path: string;
  /**
   * Compared with `previous`. A branch is changed when something in it is
   * gone, since that has no node of its own.
   */
  changed?: "new" | "changed";
  /** How many nodes inside a branch are new or changed. */
  changes?: number;
  nodes?: JsonNode[];
};

export type JsonToNodesOptions = {
  /** Return `true` to show dots in place of a value. */
  isSecret?: (path: string, key: string) => boolean;
  /**
   * The nodes from before, to mark what is new or has changed. With none,
   * nothing is marked.
   */
  previous?: ReadonlyArray<JsonNode>;
  /**
   * Split longer lists into ranges of this size. `0` splits none.
   * @default 100
   */
  rangeSize?: number;
  /** How much a branch holds. Defaults to `"3 items"` and `"3 keys"`. */
  countText?: (count: number, kind: "list" | "object") => string;
  /** The name of a range. Defaults to `"100 to 199"`, or `"200"` for one item. */
  rangeText?: (first: number, last: number) => string;
};

/**
 * Turn JSON into nodes for a `TreeView`. Text keeps its numbers as they are
 * written, and throws a `SyntaxError` when it isn't JSON. Any other value is
 * read as `JSON.stringify` writes it.
 */
export function jsonToNodes(
  input: unknown,
  options?: JsonToNodesOptions,
): JsonNode[];

/**
 * Write a node of `jsonToNodes` as JSON, such as to copy it. A hidden value
 * stays hidden. For all of an object, pass `{ kind: "object", nodes }`.
 */
export function nodeToJson(
  node: JsonNode | { kind: "object" | "list"; nodes: ReadonlyArray<JsonNode> },
  indent?: number,
): string;
