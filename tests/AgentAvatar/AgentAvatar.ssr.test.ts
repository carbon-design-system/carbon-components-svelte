// @vitest-environment node
import { renderSSR } from "../utils/ssr";
import AgentAvatarGroup from "./AgentAvatarGroup.test.svelte";

describe("AgentAvatar server render", () => {
  it("takes its place in a UserAvatarGroup", () => {
    const { document } = renderSSR(AgentAvatarGroup, {});
    expect(document.querySelectorAll("[data-overflow]")).toHaveLength(2);
  });
});
