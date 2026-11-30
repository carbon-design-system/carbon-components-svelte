/** Key definitions for CDP `Input.dispatchKeyEvent`, as Playwright names keys. */
export type KeyDef = {
  key: string;
  code: string;
  keyCode: number;
  text?: string;
  location?: number;
};

const named: Record<string, KeyDef> = {
  Backspace: { key: "Backspace", code: "Backspace", keyCode: 8 },
  Tab: { key: "Tab", code: "Tab", keyCode: 9 },
  Enter: { key: "Enter", code: "Enter", keyCode: 13, text: "\r" },
  Shift: { key: "Shift", code: "ShiftLeft", keyCode: 16, location: 1 },
  Control: { key: "Control", code: "ControlLeft", keyCode: 17, location: 1 },
  Alt: { key: "Alt", code: "AltLeft", keyCode: 18, location: 1 },
  Meta: { key: "Meta", code: "MetaLeft", keyCode: 91, location: 1 },
  Escape: { key: "Escape", code: "Escape", keyCode: 27 },
  Space: { key: " ", code: "Space", keyCode: 32, text: " " },
  " ": { key: " ", code: "Space", keyCode: 32, text: " " },
  PageUp: { key: "PageUp", code: "PageUp", keyCode: 33 },
  PageDown: { key: "PageDown", code: "PageDown", keyCode: 34 },
  End: { key: "End", code: "End", keyCode: 35 },
  Home: { key: "Home", code: "Home", keyCode: 36 },
  ArrowLeft: { key: "ArrowLeft", code: "ArrowLeft", keyCode: 37 },
  ArrowUp: { key: "ArrowUp", code: "ArrowUp", keyCode: 38 },
  ArrowRight: { key: "ArrowRight", code: "ArrowRight", keyCode: 39 },
  ArrowDown: { key: "ArrowDown", code: "ArrowDown", keyCode: 40 },
  Insert: { key: "Insert", code: "Insert", keyCode: 45 },
  Delete: { key: "Delete", code: "Delete", keyCode: 46 },
};
for (let i = 1; i <= 12; i++)
  named[`F${i}`] = { key: `F${i}`, code: `F${i}`, keyCode: 111 + i };

const punctuation: Record<string, [string, number, string?]> = {
  "-": ["Minus", 189, "_"],
  "=": ["Equal", 187, "+"],
  "[": ["BracketLeft", 219, "{"],
  "]": ["BracketRight", 221, "}"],
  "\\": ["Backslash", 220, "|"],
  ";": ["Semicolon", 186, ":"],
  "'": ["Quote", 222, '"'],
  ",": ["Comma", 188, "<"],
  ".": ["Period", 190, ">"],
  "/": ["Slash", 191, "?"],
  "`": ["Backquote", 192, "~"],
};
const DIGIT_SHIFT = ")!@#$%^&*(";

export function keyDefinition(name: string): KeyDef {
  const def = named[name];
  if (def) return def;
  if (name.length !== 1) throw new Error(`Unknown key: "${name}"`);
  const lower = name.toLowerCase();
  if (lower >= "a" && lower <= "z")
    return {
      key: name,
      code: `Key${lower.toUpperCase()}`,
      keyCode: lower.toUpperCase().charCodeAt(0),
      text: name,
    };
  if (name >= "0" && name <= "9")
    return {
      key: name,
      code: `Digit${name}`,
      keyCode: name.charCodeAt(0),
      text: name,
    };
  const shifted = DIGIT_SHIFT.indexOf(name);
  if (shifted >= 0)
    return {
      key: name,
      code: `Digit${shifted}`,
      keyCode: 48 + shifted,
      text: name,
    };
  for (const [base, [code, keyCode, shift]] of Object.entries(punctuation))
    if (name === base || name === shift)
      return { key: name, code, keyCode, text: name };
  // Any other character types as text with no physical key.
  return { key: name, code: "", keyCode: 0, text: name };
}

export const MODIFIER_BITS: Record<string, number> = {
  Alt: 1,
  Control: 2,
  Meta: 4,
  Shift: 8,
};

/**
 * Chrome on macOS runs editing keys through Cocoa commands, which synthesized
 * events skip, so Playwright sends the command along. The same subset here.
 */
export const MAC_COMMANDS: Record<string, string> = {
  Backspace: "deleteBackward",
  Delete: "deleteForward",
  ArrowLeft: "moveLeft",
  ArrowRight: "moveRight",
  ArrowUp: "moveUp",
  ArrowDown: "moveDown",
  "Shift+ArrowLeft": "moveLeftAndModifySelection",
  "Shift+ArrowRight": "moveRightAndModifySelection",
  "Shift+ArrowUp": "moveUpAndModifySelection",
  "Shift+ArrowDown": "moveDownAndModifySelection",
  "Meta+ArrowLeft": "moveToLeftEndOfLine",
  "Meta+ArrowRight": "moveToRightEndOfLine",
  "Shift+Meta+ArrowLeft": "moveToLeftEndOfLineAndModifySelection",
  "Shift+Meta+ArrowRight": "moveToRightEndOfLineAndModifySelection",
  "Alt+Backspace": "deleteWordBackward",
  "Meta+Backspace": "deleteToBeginningOfLine",
  "Meta+a": "selectAll",
  "Meta+z": "undo",
  "Meta+x": "cut",
  "Meta+c": "copy",
  "Meta+v": "paste",
  "Meta+V": "paste",
  "Shift+Meta+z": "redo",
  "Shift+Meta+Z": "redo",
  "Meta+A": "selectAll",
  Home: "scrollToBeginningOfDocument",
  End: "scrollToEndOfDocument",
  "Shift+Home": "moveToBeginningOfDocumentAndModifySelection",
  "Shift+End": "moveToEndOfDocumentAndModifySelection",
};
