// @vitest-environment node
import { compileEntry } from "./compile";

// The only weights the type tokens and component CSS use. Faces for the rest
// (100/200/450/500/700) were ~54 KB per CSS file.
const WEIGHTS = ["300", "400", "600"];

const FACE = /@font-face\s*\{[^}]*\}/g;

describe("@font-face sources", () => {
  // A face with no range covers every character, so text Plex has no glyph
  // for, such as CJK, downloaded its complete file to find none.
  it("gives every face a unicode-range, and only woff2", async () => {
    const faces = (await compileEntry("all.scss")).match(FACE) ?? [];
    expect(faces.length).toBeGreaterThan(0);
    for (const face of faces) {
      expect(face).toMatch(/unicode-range:/);
      expect(face).toMatch(/format\(["']?woff2\b/);
      expect(face).not.toMatch(/\bwoff\b/);
    }
  }, 30_000);

  it("has a face for every weight the compiled CSS asks for", async () => {
    const css = await compileEntry("all.scss");
    const faces = css.match(FACE) ?? [];
    const rest = css.replace(FACE, "");
    const declared = new Set(
      faces.map((face) => face.match(/font-weight:\s*(\w+)/)?.[1]),
    );
    const used = new Set(
      [...rest.matchAll(/font-weight:\s*(\d+)/g)].map(([, weight]) => weight),
    );

    expect([...declared].sort()).toEqual(WEIGHTS);
    expect(used.size).toBeGreaterThan(0);
    for (const weight of used) expect(WEIGHTS).toContain(weight);
  }, 30_000);
});
