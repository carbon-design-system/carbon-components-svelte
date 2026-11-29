// jest-dom's main entry extends the global `expect`, which `bun test` gives
// every preload; tests/bun/globals.ts declares its matchers for `bun:test`.
import "@testing-library/jest-dom";
