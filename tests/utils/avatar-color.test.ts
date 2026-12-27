// @vitest-environment node
import { getAvatarBackgroundColor } from "../../src/utils/avatar-color.js";

describe("getAvatarBackgroundColor", () => {
  it.each([
    ["Richard Hendricks", "teal"],
    // Hashes to a negative signed 32-bit integer.
    ["Jane Roe", "magenta"],
    ["🚀", "blue"],
  ])("gives %s the same color every time", (value, color) => {
    expect(getAvatarBackgroundColor(value)).toBe(color);
  });

  it("returns the first palette entry for empty or nullish input", () => {
    expect(getAvatarBackgroundColor("")).toBe("red");
    expect(getAvatarBackgroundColor(null)).toBe("red");
    expect(getAvatarBackgroundColor(undefined)).toBe("red");
  });

  it("supports a custom palette", () => {
    const palette = ["one", "two"] as const;
    expect(getAvatarBackgroundColor("anything", palette)).toBe("two");
  });

  it("falls back to the default palette for an empty palette", () => {
    expect(getAvatarBackgroundColor("anything", [])).toBe("green");
    expect(getAvatarBackgroundColor("", [])).toBe("red");
  });
});
