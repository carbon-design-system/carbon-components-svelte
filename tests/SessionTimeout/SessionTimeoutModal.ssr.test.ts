// @vitest-environment node
import SessionTimeoutModal from "../../src/SessionTimeout/SessionTimeoutModal.svelte";
import { createIdleTimer } from "../../src/SessionTimeout/idle-timer.js";
import { renderSSR } from "../utils/ssr";

it("renders a closed dialog, even when the session is over", () => {
  const { document } = renderSSR(SessionTimeoutModal, {
    timer: createIdleTimer({ expiresAt: Date.now() - 1000 }),
    username: "ana.costa@harborenergy.example",
  });
  const modal = document.querySelector(".bx--session-timeout-modal");
  expect(modal?.classList.contains("is-visible")).toBe(false);
  expect(document.body.textContent).not.toContain("ana.costa");
});
