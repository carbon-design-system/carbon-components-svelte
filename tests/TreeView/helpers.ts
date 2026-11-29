import { screen } from "@testing-library/svelte";
import { absorbUnhandledRejection } from "../utils/absorb-unhandled-rejection";
import { flushMacrotask } from "../utils/flush-macrotask";
import { treeItemById } from "../utils/tree-item-by-id";

/** The checkbox wrapper of a row, the click target that toggles it. */
export function checkboxFor(id: string): HTMLElement {
  const el = treeItemById(id).querySelector(".bx--checkbox-wrapper");
  assert(el instanceof HTMLElement);
  return el;
}

/** Every expanded treeitem; throws when none is expanded. */
export const getAllExpandedItems = () =>
  screen.getAllByRole("treeitem", { expanded: true });

/**
 * Runs `fn`, then asserts that exactly one throw with `message` escaped a
 * deferred dispatch, absorbed (tests/utils/absorb-unhandled-rejection.ts) so
 * it doesn't fail the test.
 */
export async function expectOneUnhandledRejection(
  message: string,
  fn: () => Promise<void>,
) {
  const trap = absorbUnhandledRejection(
    (reason) => reason instanceof Error && reason.message === message,
  );

  try {
    await fn();
    // Let the deferred dispatch run.
    await flushMacrotask();
    expect(trap.caught).toHaveLength(1);
  } finally {
    trap.dispose();
  }
}
