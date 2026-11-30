/** `@playwright/test` for the WebView harness: a fresh page per test. */
import { expect } from "./expect";
import { createTest, freshMode } from "./runner";

export const test = createTest(freshMode());
export { expect };
export const devices = {};
export const defineConfig = <T>(config: T) => config;
