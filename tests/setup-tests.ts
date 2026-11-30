/// <reference types="bun-types/test-globals" />
import { asyncMode } from "./utils/async-mode";
import "./utils/setup-jest-dom";

// Files marked `// @vitest-environment node` have no DOM to stub.
if (typeof document !== "undefined") await import("./utils/setup-globals");

// `test:async`.
if (asyncMode) await import("./setup-async.ts");
