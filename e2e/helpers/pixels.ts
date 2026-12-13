import type { DecodedImage } from "plautus";

/**
 * Reads a screenshot's pixels in the test process, so a test needn't send
 * the PNG back into the page and draw it on a canvas.
 */

/** A screenshot's width, height and RGBA bytes. */
export { decodePng as decode } from "plautus";

/** The red, green and blue of the pixel at (`x`, `y`). */
export function rgbAt(image: DecodedImage, x: number, y: number) {
  const i = (y * image.width + x) * 4;
  const { rgba } = image;
  return [rgba[i] ?? 0, rgba[i + 1] ?? 0, rgba[i + 2] ?? 0] as const;
}

/** The pixel at (`x`, `y`) as `r,g,b`, a key to count colors by. */
export function keyAt(image: DecodedImage, x: number, y: number) {
  return rgbAt(image, x, y).join(",");
}
