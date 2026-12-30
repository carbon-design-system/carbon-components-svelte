// @ts-check
import { lazyComponent } from "../utils/lazy-component.js";

/** The list of all tabs, with the Dropdown and search it brings. */
export const lazyTabsList = lazyComponent(() => import("./TabsList.svelte"));
