// @ts-check
import { lazyComponent } from "../utils/lazy-component.js";

/** Two dates with a calendar, for a facet of the type `date`. */
export const lazyFacetDates = lazyComponent(
  () => import("./FacetDates.svelte"),
);
