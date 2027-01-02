// @vitest-environment node
import { createSearch, type SearchDocument } from "../../docs/src/search";

const page = (name: string, keywords?: string): SearchDocument => ({
  id: name,
  text: name,
  description: name,
  keywords,
  href: `/components/${name}`,
  isComponent: true,
});

describe("search", () => {
  it("finds the component the query names first", () => {
    const search = createSearch([
      page("TimeSlotPicker", "booking free times time zone"),
      page("TimePicker"),
    ]);

    expect(search("time picker").map((result) => result.id)).toEqual([
      "TimePicker",
      "TimeSlotPicker",
    ]);
  });
});
