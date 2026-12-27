import { cleanup, render } from "@testing-library/svelte";
import { group, range, task } from "ostia";
import TagSetBench from "./fixtures/TagSetBench.svelte";

// TagSet measures its overflow after tick(), so a mount doesn't time that.
group("mount TagSet", () => {
  for (const size of range(10, 100)) {
    task(`${size} tags`, () => {
      render(TagSetBench, { props: { count: size } });
      cleanup();
    });
  }
});
