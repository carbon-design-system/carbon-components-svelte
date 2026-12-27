// @vitest-environment node
import { historyKeys } from "../../src/utils/history-keys.js";
import { createHistory } from "../../src/utils/history.js";

it("imports and calls the history on the server", () => {
  expect(typeof window).toBe("undefined");
  expect(typeof historyKeys).toBe("function");
  const history = createHistory();
  const undo = vi.fn();
  history.push({ label: "add", do: () => {}, undo });
  history.undo();
  expect(undo).toHaveBeenCalledTimes(1);
});
