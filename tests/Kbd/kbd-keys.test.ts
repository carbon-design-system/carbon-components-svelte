import {
  KBD_TRANSLATIONS,
  kbdKeys,
} from "carbon-components-svelte/Kbd/kbd-keys.js";

const translate = (id: keyof typeof KBD_TRANSLATIONS) => KBD_TRANSLATIONS[id];

describe("kbdKeys", () => {
  it("keeps a letter alone in lowercase, and capitalizes it with a modifier", () => {
    expect(kbdKeys("j", false, translate)).toEqual([{ label: "j", name: "j" }]);
    expect(kbdKeys("mod+k", false, translate).at(-1)).toEqual({
      label: "K",
      name: "K",
    });
  });

  it("draws Apple modifiers as icons and names them", () => {
    expect(kbdKeys("ctrl+alt+shift+mod+enter", true, translate)).toEqual([
      { label: "", name: "Control", icon: "control" },
      { label: "", name: "Option", icon: "option" },
      { label: "", name: "Shift", icon: "shift" },
      { label: "", name: "Command", icon: "command" },
      { label: "", name: "Return", icon: "return" },
    ]);
  });

  it("draws arrows as icons on every platform", () => {
    expect(kbdKeys("arrowup", false, translate)).toEqual([
      { label: "", name: "Up Arrow", icon: "arrowUp" },
    ]);
    expect(kbdKeys("arrowup", true, translate)[0].icon).toBe("arrowUp");
  });

  it("shortens the delete keys on Apple platforms and reads full names", () => {
    expect(kbdKeys("backspace", true, translate)).toEqual([
      { label: "Del", name: "Delete" },
    ]);
    expect(kbdKeys("delete", true, translate)).toEqual([
      { label: "Fwd Del", name: "Forward Delete" },
    ]);
    expect(kbdKeys("delete", false, translate)[0].label).toBe("Delete");
  });

  it("shows a modifier on its own, per platform, with its name", () => {
    expect(kbdKeys("alt", false, translate)).toEqual([
      { label: "Alt", name: "Alt" },
    ]);
    expect(kbdKeys("alt", true, translate)).toEqual([
      { label: "", name: "Option", icon: "option" },
    ]);
    expect(kbdKeys("shift", false, translate)).toEqual([
      { label: "Shift", name: "Shift" },
    ]);
    expect(kbdKeys("ctrl", false, translate)).toEqual([
      { label: "Ctrl", name: "Control" },
    ]);
    expect(kbdKeys("mod", true, translate)).toEqual([
      { label: "", name: "Command", icon: "command" },
    ]);
    expect(kbdKeys("mod", false, translate)).toEqual([
      { label: "Ctrl", name: "Control" },
    ]);
  });

  it("keeps words elsewhere", () => {
    expect(
      kbdKeys("mod+shift+tab", false, translate).map((key) => key.icon),
    ).toEqual([undefined, undefined, undefined]);
  });
});
