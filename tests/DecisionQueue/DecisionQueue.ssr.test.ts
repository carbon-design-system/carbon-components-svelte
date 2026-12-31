// @vitest-environment node
import { renderSSR } from "../utils/ssr";
import DecisionQueue from "./DecisionQueue.test.svelte";

it("opens the first item on the server, with its suggested answer", () => {
  const { document } = renderSSR(DecisionQueue, {
    items: [
      {
        id: "a",
        titleText: "Which one?",
        options: [{ id: "x", text: "This" }],
        suggestedId: "x",
      },
    ],
  });
  expect(document.querySelector("input[checked]")?.getAttribute("value")).toBe(
    "x",
  );
});
