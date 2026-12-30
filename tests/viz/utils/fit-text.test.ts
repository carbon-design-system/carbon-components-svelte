import { dropRepeats, fitText } from "../../../src/viz/utils/fit-text.js";

describe("fitText", () => {
  test.each([
    ["both have room", 200, false, { name: "Bearings", value: "€1.7M" }],
    ["the value goes first", 70, false, { name: "Bearings", value: "" }],
    [
      "below, it has the room of the name",
      70,
      true,
      {
        name: "Bearings",
        value: "€1.7M",
      },
    ],
    ["two letters say nothing", 22, false, { name: "", value: "" }],
  ])("%s", (_, width, stacked, expected) => {
    expect(fitText("Bearings", "€1.7M", width, stacked)).toEqual(expected);
  });

  test("cuts a name to three letters or more, without a value after it", () => {
    const { name, value } = fitText("Bearings", "€1.7M", 45);
    expect(name).toMatch(/^Bea[a-z]*…$/);
    expect(value).toBe("");
  });

  test("fits what it can measure", () => {
    const widthOf = (text: string) => text.length * 6;
    // The estimate of the name alone is 50.
    expect(fitText("Testing", "", 42, false, widthOf).name).toBe("Testing");
    expect(fitText("Testing", "", 41, false, widthOf).name).toBe("Testi…");
    expect(fitText("Testing", "9 ms", 78, false, widthOf).value).toBe("9 ms");
    expect(fitText("Testing", "9 ms", 77, false, widthOf).value).toBe("");
  });
});

test("dropRepeats leaves out names cut to the same letters", () => {
  const texts = ["Cen…", "Sea", "Cen…", "Sea…", ""].map((name) => ({
    name,
    value: "",
  }));
  const names = ["Center 1", "Sea", "Center 2", "Seals", "Air"];
  expect(dropRepeats(texts, names).map(({ name }) => name)).toEqual([
    "",
    "Sea",
    "",
    "Sea…",
    "",
  ]);
});
