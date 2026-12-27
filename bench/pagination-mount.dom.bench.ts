import { cleanup, render } from "@testing-library/svelte";
import Pagination from "carbon-components-svelte/Pagination/Pagination.svelte";
import { task } from "ostia";

// 100_000 items are 10_000 pages, of which the <select> lists pageWindow.
task("mount Pagination, 100000 items, default pageWindow", () => {
  render(Pagination, { props: { totalItems: 100_000 } });
  cleanup();
});

task("mount Pagination, 100000 items, pageWindow 100", () => {
  render(Pagination, {
    props: { totalItems: 100_000, pageWindow: 100 },
  });
  cleanup();
});
