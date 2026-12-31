// @ts-check
import { createTextAnchor, findTextAnchor } from "./text-anchor.js";

/**
 * @typedef {import("./text-anchor.js").TextAnchor} TextAnchor
 * @typedef {import("./text-anchor.js").TextAnchorPlace} TextAnchorPlace
 * @typedef {import("./annotation-places.js").AnnotationChange} AnnotationChange
 * @typedef {TextAnchor & { id: string | number }} Annotation
 */

/** @param {TextAnchor} anchor */
const toKey = ({ range, quote, prefix, suffix }) =>
  JSON.stringify([range.start, range.end, quote, prefix, suffix]);

export function createAnnotationPlaces() {
  /** @type {string | undefined} */
  let knownText;
  /** @type {Map<string, TextAnchorPlace>} */
  let known = new Map();
  /** @type {Map<Annotation["id"], string>} */
  const reported = new Map();

  return {
    /**
     * @param {string} text
     * @param {ReadonlyArray<Annotation>} annotations
     */
    locate(text, annotations) {
      const before = text === knownText ? known : new Map();
      knownText = text;
      known = new Map();
      const places = new Map();
      for (const annotation of annotations) {
        const key = toKey(annotation);
        const place = before.get(key) ?? findTextAnchor(text, annotation);
        known.set(key, place);
        places.set(annotation.id, place);
      }

      // Words that are gone, with all that stood around them, moved as far as
      // the ones before them.
      let shift = 0;
      const inOrder = [...annotations].sort(
        (a, b) => a.range.start - b.range.start,
      );
      for (const { id, range } of inOrder) {
        const place = places.get(id);
        if (place.status !== "gone") shift = place.start - range.start;
        else if (place.isGuess) {
          const start = Math.min(Math.max(0, range.start + shift), text.length);
          places.set(id, { ...place, start, end: start });
        }
      }
      return places;
    },

    /**
     * @param {string} text
     * @param {ReadonlyArray<Annotation>} annotations
     * @param {ReadonlyMap<Annotation["id"], TextAnchorPlace>} places
     */
    getChanges(text, annotations, places) {
      /** @type {AnnotationChange[]} */
      const changes = [];
      for (const annotation of annotations) {
        const { id } = annotation;
        const place = places.get(id);
        if (!place) continue;
        const { start, end, status } = place;
        /** @type {AnnotationChange} */
        const change = { id, range: { start, end } };
        // What stood around words that are gone finds them if they come back.
        if (status !== "gone") {
          const { prefix, suffix } = createTextAnchor(text, start, end);
          change.prefix = prefix;
          change.suffix = suffix;
        }
        const key = toKey({ ...annotation, ...change });
        if (key === toKey(annotation)) reported.delete(id);
        else if (key !== reported.get(id)) {
          reported.set(id, key);
          changes.push(change);
        }
      }
      return changes;
    },
  };
}
