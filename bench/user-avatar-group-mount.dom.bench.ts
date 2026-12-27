import { cleanup, render } from "@testing-library/svelte";
import { group, range, task } from "ostia";
import UserAvatarGroupBench from "./fixtures/UserAvatarGroupBench.svelte";

group("mount UserAvatarGroup, stackOrder=last", () => {
  for (const size of range(10, 100)) {
    task(`${size} avatars`, () => {
      render(UserAvatarGroupBench, { props: { count: size, max: 0 } });
      cleanup();
    });
  }
});
