// @ts-check

import { LINE, punctuationType, pushString, sticky } from "./lexer.js";

/** @typedef {import("./tokenize.js").Token} Token */
/** @typedef {import("./tokenize.js").TokenType} TokenType */

/** @param {string} words */
const set = (words) => new Set(words.split(" "));

/**
 * Runs `pattern` over `code`. Its groups are, in this order: comment, string,
 * number, special, word, punctuation, operator. Anything else is plain text.
 * @param {string} code
 * @param {Token[]} out
 * @param {RegExp} pattern
 * @param {(text: string, end: number) => TokenType | null} word
 * @param {{
 *   at?: (pos: number) => number,
 *   string?: (text: string) => void,
 *   special?: (text: string, end: number) => TokenType,
 *   mark?: (text: string, end: number) => void,
 * }} [on] - `at` lexes what starts there itself and returns where it ends, or
 *   -1; `string` pushes a string itself; `mark` runs before a punctuation or
 *   operator token is pushed
 */
function scan(code, out, pattern, word, on = {}) {
  let pos = 0;
  while (pos < code.length) {
    const space = sticky(WHITESPACE, code, pos);
    if (space) {
      out.push({ type: null, text: space });
      pos += space.length;
      continue;
    }
    const after = on.at?.(pos) ?? -1;
    if (after >= 0) {
      pos = after;
      continue;
    }
    pattern.lastIndex = pos;
    const m = pattern.exec(code);
    const text = m?.[0] || code[pos];
    const end = pos + text.length;
    pos = end;
    if (m?.[1]) out.push({ type: "comment", text });
    else if (m?.[2]) {
      if (on.string) on.string(text);
      else pushString(text, "string", out);
    } else if (m?.[3]) out.push({ type: "number", text });
    else if (m?.[4]) {
      out.push({ type: on.special?.(text, end) ?? "special", text });
    } else if (m?.[5]) out.push({ type: word(text, end), text });
    else if (m?.[6] || m?.[7]) {
      on.mark?.(text, end);
      out.push({ type: m[6] ? punctuationType(text) : "operator", text });
    } else out.push({ type: null, text });
  }
}

/**
 * The last token that is no space or comment.
 * @param {Token[]} out
 */
function lastToken(out) {
  for (let i = out.length - 1; i >= 0; i--) {
    const { type, text } = out[i];
    if (type !== "comment" && (type !== null || text.trim())) return out[i];
  }
  return undefined;
}

const WHITESPACE = /\s+/y;
const NEXT_IS_CALL = /\s*\(/y;
const NEXT_IS_WORD = /\s+[\p{ID_Start}_$]/uy;
const UPPERCASE = /^\p{Lu}/u;
/** `MAX_SIZE`, not `URL` or the type parameter `T`. */
const CONSTANT = /^[A-Z][A-Z\d]*_[A-Z\d_]*$/;
const CAPITALS = /^[A-Z][A-Z\d_]+$/;

const JAVA =
  /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|("""(?:[^"\\]|\\[\s\S]|"(?!""))*(?:""")?|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(0[xX][\da-fA-F_]+[lL]?|0[bB][01_]+[lL]?|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d+)?[lLfFdD]?)|(@(?!interface\b)[\p{ID_Start}_$][\p{ID_Continue}$.]*)|(@interface\b|non-sealed\b|[\p{ID_Start}_$][\p{ID_Continue}$]*)|(\.(?!\.\.)|[{}()[\];,])|(->|::|\.\.\.|[-+*/%&|^!=<>?:~]=?|@)/uy;
const JAVA_CONTROL = set(
  "if else for while do switch case default return throw try catch finally break continue",
);
const JAVA_PRIMITIVES = set(
  "void boolean byte short int long char float double",
);
const JAVA_KEYWORDS = set(
  "abstract assert extends final implements instanceof native new non-sealed private protected public static strictfp synchronized throws transient volatile",
);
const JAVA_TYPES = set("class interface enum @interface");
const NEXT_IS_RECORD = /\s+[\p{ID_Start}_$][\p{ID_Continue}$]*\s*[(<]/uy;
const NEXT_IS_TYPE_WORD = /\s+(?:class|interface|abstract|public|static)\b/y;
const NEXT_IS_YIELD = /\s+[^\s=.;)]|\s*["'(-]/y;
const BEFORE_STATEMENT = /^(?:[;{}):]|->)$/;
const NEXT_IS_DECLARED = /\s*(?:[;,:)(=[]|$)/y;
const NEXT_IS_ARROW = /\s*->/y;

/**
 * Index just past the `)` of the `(` at `start`, or -1. Strings aren't
 * skipped: it's only asked about parameters, which have none.
 * @param {string} code
 * @param {number} start
 */
function skipParams(code, start) {
  let depth = 0;
  // The limit keeps thousands of open brackets from taking quadratic time.
  const stop = Math.min(code.length, start + 1000);
  for (let i = start; i < stop; i++) {
    const c = code[i];
    if (c === "(") depth++;
    else if (c === ")") {
      if (--depth === 0) return i + 1;
    } else if (c === ";" || c === "{" || c === '"') return -1;
  }
  return -1;
}

/**
 * A name declared by a class, or a type, is a `definition`; one declared in
 * a method is a `local`.
 * @param {string} code
 * @param {Token[]} out
 */
export function lexJava(code, out) {
  /** @type {Array<"class" | "enum" | "block" | "params" | "new" | "other">} */
  const open = [];
  /** The type whose `{` comes next. */
  let pending = "";
  /** After the `=` of a field, until its `;`. */
  let initializer = false;
  let importing = false;
  /** After `new`, until the `(` of its arguments. */
  let creating = false;
  let closed = "";
  scan(
    code,
    out,
    JAVA,
    (name, end) => {
      const previous = lastToken(out);
      const before = previous?.text ?? "";
      const where = open[open.length - 1];
      if (importing) {
        if (name === "static") return "keyword";
        return UPPERCASE.test(name) ? "type-name" : "namespace";
      }
      const call = sticky(NEXT_IS_CALL, code, end) !== null;
      if (before === ".") {
        if (name === "class") return "keyword";
        if (name === "this" || name === "super") return "self";
        if (call) return creating ? "type-name" : "function";
        if (CAPITALS.test(name)) return "constant";
        return UPPERCASE.test(name) ? "type-name" : "property-name";
      }
      if (before === "::") return name === "new" ? "keyword" : "function";
      if (name === "import" || name === "package") {
        importing = true;
        return "module-keyword";
      }
      if (JAVA_CONTROL.has(name)) return "control-keyword";
      if (
        JAVA_TYPES.has(name) ||
        (name === "record" && sticky(NEXT_IS_RECORD, code, end))
      ) {
        pending = name;
        return "definition-keyword";
      }
      if (name === "new") creating = true;
      if (JAVA_KEYWORDS.has(name) || JAVA_PRIMITIVES.has(name)) {
        return "keyword";
      }
      if (name === "true" || name === "false") return "bool";
      if (name === "null") return "null";
      if (name === "this" || name === "super") return "self";
      if (previous?.type === "definition-keyword") return "definition";
      // These are names too: `record.id()`, `var yield = 1`.
      if (
        (name === "var" && sticky(NEXT_IS_WORD, code, end)) ||
        (name === "sealed" && sticky(NEXT_IS_TYPE_WORD, code, end)) ||
        (name === "permits" && pending)
      ) {
        return "keyword";
      }
      if (
        name === "yield" &&
        BEFORE_STATEMENT.test(before) &&
        sticky(NEXT_IS_YIELD, code, end)
      ) {
        return "control-keyword";
      }
      if (where === "enum" && (before === "{" || before === ",")) {
        return "definition";
      }
      const typed =
        previous?.type === "type-name" ||
        JAVA_PRIMITIVES.has(before) ||
        before === "var" ||
        before === ">" ||
        before === "]" ||
        before === "...";
      if ((where === "class" || where === "enum") && !initializer) {
        if (call && (typed || UPPERCASE.test(name))) return "definition";
        if (typed && sticky(NEXT_IS_DECLARED, code, end)) return "definition";
        if (
          before === "," &&
          !pending &&
          !UPPERCASE.test(name) &&
          sticky(NEXT_IS_DECLARED, code, end)
        ) {
          return "definition";
        }
      }
      if (call) return creating ? "type-name" : "function";
      if (CONSTANT.test(name)) return "constant";
      if (before === "case" && CAPITALS.test(name)) return "constant";
      if (UPPERCASE.test(name)) return "type-name";
      if (typed && sticky(NEXT_IS_DECLARED, code, end)) return "local";
      if (sticky(NEXT_IS_ARROW, code, end)) return "local";
      return where === "params" && (before === "(" || before === ",")
        ? "local"
        : null;
    },
    {
      special: () => "annotation",
      mark: (c, end) => {
        const where = open[open.length - 1];
        const previous = lastToken(out);
        if (c === "(") {
          if (creating) open.push("new");
          else {
            const close =
              previous?.type === "function" ? -1 : skipParams(code, end - 1);
            open.push(
              close >= 0 && sticky(NEXT_IS_ARROW, code, close)
                ? "params"
                : "other",
            );
          }
          creating = false;
        } else if (c === "[") {
          open.push("other");
          creating = false;
        } else if (c === "{") {
          if (pending) open.push(pending === "enum" ? "enum" : "class");
          else if (closed === "new" && previous?.text === ")") {
            open.push("class");
          } else if (where === "enum" && !initializer) open.push("class");
          else open.push("block");
          pending = "";
          initializer = false;
        } else if (c === ")" || c === "]" || c === "}") {
          closed = open.pop() ?? "";
          if (c === "}") initializer = false;
        } else if (c === ";") {
          importing = false;
          initializer = false;
          pending = "";
          creating = false;
          // The constants of an enum end here.
          if (where === "enum") open[open.length - 1] = "class";
        } else if (c === "=" && (where === "class" || where === "enum")) {
          initializer = true;
        }
      },
    },
  );
}

const GO =
  /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|("(?:\\.|[^"\\\n])*"?|`[^`]*`?|'(?:\\.|[^'\\\n])*'?)|((?:0[xX][\da-fA-F_]+(?:\.[\da-fA-F_]*)?(?:[pP][+-]?\d+)?|0[bBoO][\d_]+|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d+)?)i?)|((?!))|([\p{ID_Start}_][\p{ID_Continue}]*)|(:(?!=)|\.(?!\.\.)|[{}()[\];,])|(:=|\.\.\.|<-|&\^=?|<<=?|>>=?|&&|\|\||\+\+|--|[-+*/%&|^!=<>~]=?)/uy;
const GO_CONTROL = set(
  "if else for range switch case default select return break continue goto fallthrough defer go",
);
const GO_DEFINITION = set("func type var const");
const GO_KEYWORDS = set("chan interface map struct");
const GO_TYPES = set(
  "any bool byte comparable complex64 complex128 error float32 float64 int int8 int16 int32 int64 rune string uint uint8 uint16 uint32 uint64 uintptr",
);
const NEXT_IS_KEY_COLON = /[^\S\n]*:(?!=)/y;
/** A parameter before its type: `ctx context.Context`, `a, b int`. */
const NEXT_IS_PARAM_TYPE = /[^\S\n]+[^\s),]|[^\S\n]*,/y;

/**
 * @param {string} code
 * @param {Token[]} out
 */
export function lexGo(code, out) {
  /** @type {string[]} */
  const open = [];
  /** The last bracket that closed, and whether a `case` is before its `:`. */
  let closed = "";
  let inCase = false;
  /** The declaration a list of names belongs to: `var a, b = 1, 2`. */
  let declares = "";
  /** Whether the next token is the first on its line. */
  const startsLine = () => {
    const last = out[out.length - 1];
    return !last || (last.type === null && last.text.includes("\n"));
  };
  const inBlock = () => open.includes("block");
  scan(
    code,
    out,
    GO,
    (name, end) => {
      const previous = lastToken(out);
      const before = previous?.text ?? "";
      const where = open[open.length - 1];
      const call = code[end] === "(";
      if (before === ".") return call ? "function" : "property-name";
      if (name === "package" || name === "import") return "module-keyword";
      if (before === "package") return "namespace";
      if (startsLine()) declares = "";
      if (GO_CONTROL.has(name)) {
        if (name === "case") inCase = true;
        return "control-keyword";
      }
      if (GO_DEFINITION.has(name)) {
        // `switch value.(type)`
        if (name === "type" && before === "(" && where === "(") {
          return "keyword";
        }
        declares = name;
        return "definition-keyword";
      }
      if (GO_KEYWORDS.has(name)) return "keyword";
      if (name === "true" || name === "false") return "bool";
      if (name === "nil") return "null";
      if (before === "import" || where === "import") return "namespace";
      // `func name(`, and `func (r *Type) name(`.
      if (
        before === "func" ||
        (before === ")" && closed === "receiver" && call)
      ) {
        return "definition";
      }
      if (
        previous?.type === "definition-keyword" ||
        (before === "," && declares && (!where || where === "block")) ||
        ((where === "const" || where === "var" || where === "type") &&
          (startsLine() || before === "("))
      ) {
        if (startsLine() || before === "(") declares = where ?? "";
        return inBlock() ? "local" : "definition";
      }
      if (where === "interface" && startsLine() && call) return "definition";
      if (
        where === "struct" &&
        (startsLine() || before === "{" || before === ",")
      ) {
        return "property-name";
      }
      if (GO_TYPES.has(name)) return "type-name";
      if (
        (where === "params" || where === "receiver") &&
        (before === "(" || before === ",") &&
        !UPPERCASE.test(name) &&
        sticky(NEXT_IS_PARAM_TYPE, code, end)
      ) {
        return "local";
      }
      if (call) return "function";
      if (name === "iota") return "constant";
      if (
        !inCase &&
        (before === "{" || before === ",") &&
        sticky(NEXT_IS_KEY_COLON, code, end)
      ) {
        return "property-name";
      }
      return UPPERCASE.test(name) ? "type-name" : null;
    },
    {
      string: (text) => {
        if (text[0] === "`") out.push({ type: "string", text });
        else pushString(text, "string", out);
      },
      mark: (c) => {
        const previous = lastToken(out);
        const before = previous?.text ?? "";
        const where = open[open.length - 1];
        if (c === "(") {
          if (before === "func") {
            // A receiver has no brackets around it; a function value can.
            open.push(open.length ? "params" : "receiver");
          } else if (
            (previous?.type === "definition" && declares === "func") ||
            (previous?.type === "definition" && where === "interface") ||
            // Results, and the parameters after type parameters.
            (before === ")" &&
              (closed === "params" || closed === "receiver")) ||
            (before === "]" && declares === "func" && !open.length)
          ) {
            open.push("params");
          } else if (previous?.type === "definition-keyword") open.push(before);
          else open.push(before === "import" ? "import" : "(");
        } else if (c === "{") {
          if (before === "struct" || before === "interface") open.push(before);
          else open.push("block");
          declares = "";
        } else if (c === "[") open.push("[");
        else if (c === ")" || c === "}" || c === "]") {
          closed = open.pop() ?? "";
        } else if (c === ":") inCase = false;
        else if (c === "=" || c === ";") declares = "";
        else if (c === ":=") {
          // `value, err := f()` declares both.
          for (let i = out.length - 1; i >= 0; i--) {
            const { type, text } = out[i];
            if (type === null && text.trim()) out[i] = { type: "local", text };
            else if (text !== "," && (text.trim() || text.includes("\n"))) {
              break;
            }
          }
        }
      },
    },
  );
}

const SQL =
  /(--[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|([eE]'(?:\\[\s\S]|''|[^'\\])*'?|[bBnNxX]?'(?:''|[^'])*'?)|((?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)|(\$\d+|:[\p{ID_Start}_][\p{ID_Continue}]*|@{1,2}[\p{ID_Start}_][\p{ID_Continue}$]*)|("(?:""|[^"])*"?|`[^`]*`?|[\p{ID_Start}_][\p{ID_Continue}$]*)|([{}()[\];,.])|(::|:=|<=>|<>|->>?|#>>?|@>|<@|\|\||\?[|&]?|!~\*?|~\*|[-+*/%<>=!&|^~#:@]=?)/uy;
const SQL_KEYWORDS = set(
  "add all alter analyze and any as asc auto_increment begin between both by cascade case check collate column commit conflict constraint create cross current_date current_time current_timestamp current_user declare default delete desc distinct do drop else elsif end except execute exists explain fetch for foreign from full function grant group having if ilike in index inner insert instead intersect into is isnull join language lateral leading left like limit loop natural not notnull nulls offset on or order outer over overlaps partition perform primary procedure raise recursive references restrict returning returns revoke right rollback savepoint select set similar some table tablesample then to trailing transaction trigger truncate union unique unsigned update using vacuum values view when where while window with within",
);
/** Keywords that are also functions: `left(name, 2)`. */
const SQL_FUNCTIONS = set("if insert left right truncate");
const SQL_TYPES = set(
  "bigint bigserial bit blob boolean bool bytea char character date datetime decimal double enum float inet int integer interval json jsonb mediumint mediumtext money nchar numeric nvarchar real serial smallint smallserial text time timestamp timestamptz tinyint uuid varbinary varchar year",
);
/**
 * Words that are names more often than keywords, with the words they follow
 * as a keyword.
 * @type {Map<string, Set<string>>}
 */
const SQL_AFTER = new Map(
  Object.entries({
    action: "no",
    aggregate: "create drop alter",
    concurrently: "index view",
    current: "and between range rows",
    data: "set with no",
    database: "create drop alter",
    domain: "create drop alter",
    each: "for",
    extension: "create drop",
    filter: ")",
    first: "nulls fetch",
    key: "primary foreign duplicate no",
    last: "nulls",
    materialized: "create drop refresh as not alter",
    next: "fetch",
    no: "delete update on",
    nothing: "do",
    of: "update instead insert",
    only: "from row rows update",
    ordinality: "with",
    policy: "create drop alter",
    precision: "double",
    range: "by (",
    replace: "or",
    role: "create drop alter",
    row: "current each for",
    rows: "by ) (",
    schema: "create drop alter",
    security: "level",
    sequence: "create drop alter",
    temp: "create replace",
    temporary: "create replace",
    time: "with at without",
    type: "create drop alter",
    unbounded: "between rows range and",
    unlogged: "create",
    user: "create drop alter",
    varying: "character bit",
    without: "time timestamp",
    zone: "time",
  }).map(([word, after]) => [word, set(after)]),
);
/** More of them, which are keywords only in capitals: `OWNER TO`. */
const SQL_CAPITALS = set(
  "AT CACHE CALLED CHARSET COMMENT COST COSTS CURRENT CYCLE DELIMITER ENGINE EXCLUDE IGNORE IMMUTABLE INCREMENT INDEX INHERITS KEY MAXVALUE MINVALUE NO OFF ONLY OWNED OWNER RANGE REFRESH RENAME REPLACE RESET RESPECT ROWS SHOW STABLE START STRICT TRUNCATE USE VOLATILE",
);
/** The same for words that a word after them makes a keyword. */
const SQL_BEFORE =
  /(?:at\s+time|refresh\s+materialized|rename\s+(?:to|column)|replace\s+(?:into|view)|row\s+level|rows\s+only|(?:rows|range|groups)\s+(?:between|unbounded|current)|materialized\s+view|(?:unbounded|current|\d+|row)\s+(?:preceding|following)|double\s+precision)\b/iy;
/** What `CREATE` makes, before its name. */
const SQL_OBJECTS = set(
  "aggregate database domain extension function index policy procedure role schema sequence table trigger type user view",
);
/** `name AS (`, a query named by `WITH`. */
const NEXT_IS_QUERY =
  /\s*(?:\([^()]*\)\s*)?as\s+(?:(?:not\s+)?materialized\s+)?\(/iy;
/** Between what `CREATE` makes and its name. */
const CREATE_WORDS = set("if not exists concurrently on");
const BEFORE_WITH = set("; ( as explain analyze");
const FRAME_BOUND = /^(?:unbounded|row|\d+|')/;
const NEXT_IS_STRING = /\s*'/y;
const DOLLAR_QUOTE = /\$(?:[A-Za-z_]\w*)?\$/y;
/** A `?` that stands for a value, not the operator of `data ? 'key'`. */
const BEFORE_VALUE = /^(?:[(,=<>+*/|-]|.*[=>])$/;

/**
 * @param {string} code
 * @param {Token[]} out
 */
export function lexSql(code, out) {
  /** After `CREATE`, until the name it gives. */
  let creates = "";
  /** After `WITH`, where each query has a name. */
  let queries = false;
  scan(
    code,
    out,
    SQL,
    (text, end) => {
      const previous = lastToken(out);
      const before = previous?.text.toLowerCase() ?? "";
      const word = text.toLowerCase();
      const call = code[end] === "(";
      const quoted = text[0] === '"' || text[0] === "`";
      const member = before === ".";
      if (creates === "name" && (quoted || member || !CREATE_WORDS.has(word))) {
        if (code[end] !== ".") creates = "named";
        return "definition";
      }
      if (!quoted && !member) {
        if (creates === "create" && SQL_OBJECTS.has(word)) {
          creates = "name";
          return "keyword";
        }
        if (word === "true" || word === "false") return "bool";
        if (word === "null") return "null";
        if (word === "create") creates = "create";
        if (word === "with" && (!previous || BEFORE_WITH.has(before))) {
          queries = true;
        }
        if (
          SQL_TYPES.has(word) &&
          (before === "::" ||
            before === "as" ||
            before === "type" ||
            before === "returns" ||
            previous?.type === null ||
            previous?.type === "local" ||
            previous?.type === "special" ||
            sticky(NEXT_IS_STRING, code, end))
        ) {
          return "keyword";
        }
        if (SQL_KEYWORDS.has(word) && !(call && SQL_FUNCTIONS.has(word))) {
          return "keyword";
        }
        if (SQL_AFTER.get(word)?.has(before)) return "keyword";
        if (!call && SQL_CAPITALS.has(text)) return "keyword";
        if (sticky(SQL_BEFORE, code, end - text.length)) return "keyword";
        if (
          (word === "preceding" || word === "following") &&
          FRAME_BOUND.test(before)
        ) {
          return "keyword";
        }
      }
      if (
        queries &&
        (before === "with" ||
          before === "recursive" ||
          (before === "," && sticky(NEXT_IS_QUERY, code, end)))
      ) {
        return "definition";
      }
      if (before === "::") return "type-name";
      if (before === "as") return "local";
      // `INSERT INTO users(id)` and `CREATE INDEX … ON users(id)` are no calls.
      if (
        call &&
        !quoted &&
        before !== "into" &&
        before !== "references" &&
        !(before === "on" && creates)
      ) {
        return "function";
      }
      return member ? "property-name" : null;
    },
    {
      at: (pos) => {
        const c = code[pos];
        if (c === "?") {
          const previous = lastToken(out);
          if (
            previous?.type !== "keyword" &&
            !BEFORE_VALUE.test(previous?.text ?? "")
          ) {
            return -1;
          }
          out.push({ type: "special", text: c });
          return pos + 1;
        }
        const quote = c === "$" ? sticky(DOLLAR_QUOTE, code, pos) : null;
        if (!quote) return -1;
        const start = pos + quote.length;
        const close = code.indexOf(quote, start);
        const stop = close < 0 ? code.length : close;
        const before = lastToken(out)?.text.toLowerCase();
        out.push({ type: "string", text: quote });
        // The body of a function is SQL too.
        if (before === "as" || before === "do") {
          lexSql(code.slice(start, stop), out);
        } else if (stop > start) {
          out.push({ type: "string", text: code.slice(start, stop) });
        }
        if (close < 0) return stop;
        out.push({ type: "string", text: quote });
        return stop + quote.length;
      },
      mark: (c) => {
        if (c === ";") {
          creates = "";
          queries = false;
        }
      },
    },
  );
}

const PROMQL =
  /(#[^\n]*)|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|`[^`]*`?)|((?:\d+(?:ms|[smhdwy]))+|0[xX][\da-fA-F]+|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)|(\$\w+|\$\{[^}\n]*\}?)|(:?[A-Za-z_][\w:]*)|([{}()[\],:])|(=~|!~|[=!<>]=|[-+*/%^=<>@])/y;
const PROMQL_KEYWORDS = set(
  "and atan2 bool by group_left group_right ignoring offset on or unless without",
);
const PROMQL_GROUPING = set("by group_left group_right ignoring on without");
const NEXT_IS_AGGREGATION = /\s*(?:\(|(?:by|without)\b)/y;

/**
 * @param {string} code
 * @param {Token[]} out
 */
export function lexPromql(code, out) {
  /** Whether each open bracket holds label names. @type {boolean[]} */
  const open = [];
  scan(
    code,
    out,
    PROMQL,
    (name, end) => {
      const labels = open[open.length - 1];
      if (labels) return "property-name";
      if (PROMQL_KEYWORDS.has(name)) return "keyword";
      if (name === "Inf" || name === "NaN") return "number";
      return sticky(NEXT_IS_AGGREGATION, code, end)
        ? "function"
        : "variable-name";
    },
    {
      mark: (c) => {
        if (c === "{") open.push(true);
        else if (c === "(") {
          open.push(PROMQL_GROUPING.has(lastToken(out)?.text ?? ""));
        } else if (c === "[") open.push(false);
        else if (c === "}" || c === ")" || c === "]") open.pop();
      },
    },
  );
}

const SPACE_CHAR = /\s/;
const NOT_SPACE = /\S/;
const YAML_SPACE = /[^\S\n]+/y;
const YAML_REST = /[^\n]*/y;
const YAML_LINE = /[^\n]*\n?/y;
const YAML_DOCUMENT = /(?:---|\.\.\.)(?=\s|$)/y;
/** `- `, `? ` and `: `. */
const YAML_INDICATOR = /[-?:](?=\s|$)/y;
const YAML_PROPERTY = /[&*][^\s,[\]{}]+|!(?:<[^>\s]*>|[^\s,[\]{}]*)/y;
const YAML_QUOTED = /"(?:\\[\s\S]|[^"\\])*"|'(?:''|[^'])*'/y;
const YAML_BLOCK = /[|>][-+\d]*(?=[^\S\n]*(?:#|\r?\n|$))/y;
const YAML_PLAIN = /[^\s](?:[^\s:]|:(?=\S)|[^\S\n]+(?=[^\s#:]|:\S))*/y;
const YAML_FLOW_PLAIN =
  /[^\s,[\]{}](?:[^\s:,[\]{}]|:(?=[^\s,[\]{}])|[^\S\n]+(?=[^\s#:,[\]{}]|:[^\s,[\]{}]))*/y;
const YAML_COLON = /([^\S\n]*):(?=\s|$)/y;
const YAML_FLOW_COLON = /([^\S\n]*):/y;
const YAML_BOOL = /^(?:true|false|yes|no|on|off)$/i;
const YAML_NULL = /^(?:null|~)$/i;
/** Also with a unit: `30s`, `512Mi`, `80%`. */
const YAML_NUMBER =
  /^[-+]?(?:0x[\da-f]+|0o[0-7]+|\d[\d_]*(?:\.\d*)?(?:e[-+]?\d+)?|\.\d+|\.inf|\.nan)(?:[numkMGTPE]i?|ms|us|ns|[smhdwy]|[KMGT]B|%)?$/;
/** Templates in values: GitHub's and Helm's. */
const YAML_TEMPLATE_START = /\{\{[^{}\n]*\}\}/y;
const YAML_TEMPLATE = /\$?\{\{[^{}\n]*\}\}/g;
const SHELL_KEYS = set("run command script before_script after_script");

/**
 * @param {string} text
 * @returns {TokenType}
 */
function scalarType(text) {
  if (YAML_BOOL.test(text)) return "bool";
  if (YAML_NULL.test(text)) return "null";
  return YAML_NUMBER.test(text) ? "number" : "string";
}

/**
 * @param {string} text
 * @param {TokenType} type
 * @param {Token[]} out
 */
function pushScalar(text, type, out) {
  // Only double quotes have escapes.
  const escapes = text[0] === '"';
  let last = 0;
  /** @param {number} end */
  const pushText = (end) => {
    const part = text.slice(last, end);
    if (part && escapes) pushString(part, type, out);
    else if (part) out.push({ type, text: part });
  };
  for (const match of text.matchAll(YAML_TEMPLATE)) {
    pushText(match.index ?? 0);
    out.push({ type: "special", text: match[0] });
    last = (match.index ?? 0) + match[0].length;
  }
  pushText(text.length);
}

/**
 * YAML, with the scripts of a workflow (`run: |`) read as shell and the
 * rules of Prometheus (`expr:`) as PromQL.
 * @param {string} code
 * @param {Token[]} out
 * @param {(code: string, out: Token[]) => void} lexShell
 */
export function lexYaml(code, out, lexShell) {
  let pos = 0;
  let lineStart = 0;
  let flow = 0;
  /** The last key and where it, or the `-` after it, starts on its line. */
  let key = "";
  let parent = -1;

  /**
   * Where the lines deeper than the key end.
   * @param {number} at - the start of a line
   */
  const nestedEnd = (at) => {
    let end = at;
    LINE.lastIndex = at;
    while (end < code.length) {
      const line = LINE.exec(code)?.[0] ?? "";
      const deep = line.search(NOT_SPACE);
      if (deep >= 0 && deep <= parent) break;
      end += line.length;
    }
    return end;
  };
  const inner = () =>
    SHELL_KEYS.has(key) ? lexShell : key === "expr" ? lexPromql : undefined;
  /** @param {string} text @param {TokenType | null} type */
  const push = (text, type) => {
    out.push({ type, text });
    pos += text.length;
  };

  while (pos < code.length) {
    if (code[pos] === "\n") {
      push("\n", null);
      lineStart = pos;
      continue;
    }
    const space = sticky(YAML_SPACE, code, pos);
    if (space) {
      push(space, null);
      continue;
    }
    const c = code[pos];
    const column = pos - lineStart;
    if (c === "#" && (column === 0 || SPACE_CHAR.test(code[pos - 1]))) {
      push(sticky(YAML_REST, code, pos) ?? c, "comment");
      continue;
    }
    if (column === 0 && !flow) {
      const mark =
        c === "%"
          ? sticky(YAML_REST, code, pos)
          : sticky(YAML_DOCUMENT, code, pos);
      if (mark) {
        push(mark, "meta");
        key = "";
        parent = -1;
        continue;
      }
    }
    if (!flow && sticky(YAML_INDICATOR, code, pos)) {
      if (c !== ":") parent = column;
      push(c, "punctuation");
      continue;
    }
    const template = c === "{" ? sticky(YAML_TEMPLATE_START, code, pos) : null;
    if (template) {
      push(template, "special");
      continue;
    }
    if (c === "{" || c === "[") flow++;
    else if (flow && (c === "}" || c === "]")) flow--;
    if (
      c === "{" ||
      c === "[" ||
      c === "}" ||
      c === "]" ||
      (flow && c === ",")
    ) {
      push(c, punctuationType(c));
      continue;
    }
    const property = sticky(YAML_PROPERTY, code, pos);
    if (property) {
      push(property, "special");
      continue;
    }
    const block = flow ? null : sticky(YAML_BLOCK, code, pos);
    if (block) {
      push(block, "operator");
      const rest = sticky(YAML_REST, code, pos) ?? "";
      const note = rest.indexOf("#");
      if (note >= 0) {
        if (note) push(rest.slice(0, note), null);
        push(rest.slice(note), "comment");
      } else if (rest) push(rest, null);
      if (code[pos] !== "\n") continue;
      push("\n", null);
      const end = nestedEnd(pos);
      const text = code.slice(pos, end);
      const lex = inner();
      if (lex) lex(text, out);
      else if (text) pushScalar(text, "string", out);
      pos = end;
      lineStart = pos;
      continue;
    }
    const quoted = sticky(YAML_QUOTED, code, pos);
    const text =
      quoted ?? sticky(flow ? YAML_FLOW_PLAIN : YAML_PLAIN, code, pos) ?? c;
    const end = pos + text.length;
    // JSON's `"a":1` needs no space.
    const colon = sticky(
      flow && quoted ? YAML_FLOW_COLON : YAML_COLON,
      code,
      end,
    );
    if (colon && !text.includes("\n")) {
      push(text, "property-name");
      if (colon.length > 1) push(colon.slice(0, -1), null);
      push(":", "punctuation");
      if (!flow) {
        key = quoted ? text.slice(1, -1) : text;
        parent = column;
      }
      continue;
    }
    const lex = quoted || flow ? undefined : inner();
    if (lex) {
      const line = pos + (sticky(YAML_LINE, code, pos) ?? "").length;
      const stop = nestedEnd(line);
      lex(code.slice(pos, stop), out);
      pos = stop;
      lineStart = pos;
      continue;
    }
    pushScalar(text, quoted ? "string" : scalarType(text), out);
    pos = end;
    const newline = text.lastIndexOf("\n");
    if (newline >= 0) lineStart = end - text.length + newline + 1;
  }
}
