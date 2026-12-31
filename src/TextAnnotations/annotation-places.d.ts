import type { TextAnchor, TextAnchorPlace } from "./text-anchor.js";

type Id = string | number;

export type AnnotationChange = {
  id: Id;
  range: { start: number; end: number };
  prefix?: string;
  suffix?: string;
};

export function createAnnotationPlaces(): {
  /** Finds what isn't known yet for this text. */
  locate<Annotation extends TextAnchor & { id: Id }>(
    text: string,
    annotations: ReadonlyArray<Annotation>,
  ): Map<Annotation["id"], TextAnchorPlace>;
  /** What to store, without what was already said. */
  getChanges(
    text: string,
    annotations: ReadonlyArray<TextAnchor & { id: Id }>,
    places: ReadonlyMap<Id, TextAnchorPlace>,
  ): AnnotationChange[];
};
