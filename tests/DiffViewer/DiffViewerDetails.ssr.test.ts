// @vitest-environment node
import { renderSSR } from "../utils/ssr";
import DiffViewerDetails from "./DiffViewerDetails.test.svelte";

it("shows the details of a line that is far from a change on the server", () => {
  const oldText = Array.from({ length: 20 }, (_, i) => `line ${i}`).join("\n");
  const { document } = renderSSR(DiffViewerDetails, {
    oldText,
    newText: `${oldText} changed`,
    details: [{ id: "far", side: "new", number: 4 }],
  });
  const group = document.querySelector("[role=group]");
  expect(group?.getAttribute("aria-label")).toBe("Line 4");
});
