import { createTextMeasure } from "../../src/utils/clamp-middle.js";

describe("createTextMeasure", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  it("keeps its font when another text is measured in between", () => {
    const pen = {
      font: "",
      measureText: (text: string) => ({
        width: text.length * Number(/(\d+)px/.exec(pen.font)?.[1]),
      }),
    };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      pen as unknown as GPUCanvasContext,
    );
    const measureIn = (fontSize: string) => {
      const node = document.createElement("p");
      node.style.fontSize = fontSize;
      document.body.append(node);
      return createTextMeasure(node);
    };

    const small = measureIn("10px");
    const large = measureIn("40px");

    expect(small("Oslo")).toBe(40);
    expect(large("Oslo")).toBe(160);
    expect(small("Kiel, Oslo")).toBe(100);
  });
});
