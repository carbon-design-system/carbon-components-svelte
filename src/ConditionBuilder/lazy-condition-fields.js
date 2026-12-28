// @ts-check
import { lazyComponent } from "../utils/lazy-component.js";

/** The calendar, for a field of the type `date`. */
export const lazyConditionDate = lazyComponent(
  () => import("./ConditionDate.svelte"),
);

/** The list that takes several items, for the operators `in` and `notIn`. */
export const lazyConditionItems = lazyComponent(
  () => import("../MultiSelect/MultiSelect.svelte"),
);
