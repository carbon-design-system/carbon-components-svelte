// @vitest-environment node
import TimeSlotPicker from "carbon-components-svelte/TimeSlotPicker/TimeSlotPicker.svelte";
import { renderSSR } from "../utils/ssr";

const slots = [new Date("2026-12-10T16:00:00Z")];
const today = new Date(2026, 11, 2);

function times(props: Record<string, unknown>) {
  const { document } = renderSSR(TimeSlotPicker, { today, ...props });
  return Array.from(document.querySelectorAll("[role=radio]"), (radio) =>
    radio.textContent?.trim().replace(/\s/g, " "),
  );
}

describe("TimeSlotPicker server render", () => {
  it("writes the times only in a zone it was given", () => {
    expect(times({ slots, timeZone: "Europe/Berlin" })).toEqual(["5:00 PM"]);
    expect(times({ slots })).toEqual([]);
  });

  it("doesn't call a month empty before its times have loaded", () => {
    const { document } = renderSSR(TimeSlotPicker, {
      today,
      timeZone: "Europe/Berlin",
    });
    expect(document.body.textContent).not.toContain("No free times in");
  });
});
