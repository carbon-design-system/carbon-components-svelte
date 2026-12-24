// @vitest-environment node
import { createMessages } from "carbon-components-svelte/Notification/messages.js";
import NotificationsPanel from "carbon-components-svelte/NotificationsPanel/NotificationsPanel.svelte";
import { renderSSR } from "../utils/ssr";

it("renders the groups on the server, without closing a toast", () => {
  const now = Date.UTC(2026, 11, 21, 9);
  const messages = createMessages([
    { title: "Backup failed", needsAction: true, timestamp: now },
    { title: "Report is ready", timestamp: now },
  ]);
  const { document } = renderSSR(NotificationsPanel, {
    messages,
    now,
    locale: "en",
    timeZone: "UTC",
  });
  expect(
    Array.from(document.querySelectorAll("h3"), (heading) =>
      heading.textContent?.replaceAll(/\s+/g, " ").trim(),
    ),
  ).toEqual(["Needs attention 1", "Today"]);
  expect(document.querySelectorAll("li")).toHaveLength(2);
});
