import type { Locator, Page } from "@playwright/test";

/** Reads a screenshot's pixels as `rgb(r, g, b)` strings, decoded in the page. */
export async function pixels(page: Page, source: Locator | Buffer) {
  const png = Buffer.isBuffer(source) ? source : await source.screenshot();
  const { width, height, data } = await page.evaluate(async (base64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${base64}`;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = img.height;
    const context = canvas.getContext("2d") as CanvasRenderingContext2D;
    context.drawImage(img, 0, 0);
    const { data } = context.getImageData(0, 0, img.width, img.height);
    return { width: img.width, height: img.height, data: [...data] };
  }, png.toString("base64"));
  return {
    width,
    height,
    at(x: number, y: number) {
      const i = (y * width + x) * 4;
      return `rgb(${data[i]}, ${data[i + 1]}, ${data[i + 2]})`;
    },
  };
}
