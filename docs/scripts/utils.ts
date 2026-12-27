import fs from "node:fs";
import { COMPONENTS_PATH, PAGE_EXTENSION, PAGES_PATH } from "./constants";

/** The sorted names of the page files directly under `dir`. */
function pageNames(dir: string): string[] {
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(PAGE_EXTENSION))
    .map((f) => f.slice(0, -PAGE_EXTENSION.length))
    .sort((a, b) => a.localeCompare(b));
}

export const getComponentNames = () => pageNames(COMPONENTS_PATH);
export const getGuideNames = () => pageNames(PAGES_PATH);
