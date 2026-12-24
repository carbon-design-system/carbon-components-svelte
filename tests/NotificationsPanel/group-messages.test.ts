import { createMessages } from "carbon-components-svelte/Notification/messages.js";
import {
  groupMessages,
  limitGroups,
  messageTime,
} from "carbon-components-svelte/NotificationsPanel/group-messages.js";
import { get } from "svelte/store";

const now = Date.UTC(2026, 11, 21, 9);
const HOUR = 3_600_000;
const options = {
  now,
  locale: "en",
  timeZone: "UTC",
  attention: "Needs attention",
  running: "Running",
};

const group = (
  data: Parameters<typeof createMessages>[0],
  patch: Partial<typeof options> = {},
) =>
  groupMessages(get(createMessages(data)), { ...options, ...patch }).map(
    ({ label, messages }) => [label, messages.map(({ title }) => title)],
  );

describe("groupMessages", () => {
  it("puts what needs somebody first, then what runs, then the days", () => {
    expect(
      group([
        { title: "now", timestamp: now },
        { title: "last night", timestamp: now - 10 * HOUR },
        { title: "last week", timestamp: now - 72 * HOUR },
        { title: "last year", timestamp: Date.UTC(2025, 11, 1) },
        { title: "job", progress: {}, timestamp: now - 80 * HOUR },
        { title: "old task", needsAction: true, timestamp: now - 90 * HOUR },
        { title: "failed job", needsAction: true, progress: {} },
      ]),
    ).toEqual([
      ["Needs attention", ["failed job", "old task"]],
      ["Running", ["job"]],
      ["Today", ["now"]],
      ["Yesterday", ["last night"]],
      ["Friday, December 18", ["last week"]],
      ["Monday, December 1, 2025", ["last year"]],
    ]);
  });

  it("takes the days of the time zone, and names them in the locale", () => {
    const data = [{ title: "late", timestamp: now - 10 * HOUR }];
    expect(group(data, { timeZone: "America/New_York" })).toEqual([
      ["Yesterday", ["late"]],
    ]);
    expect(group(data, { timeZone: "Asia/Tokyo" })).toEqual([
      ["Today", ["late"]],
    ]);
    expect(group(data, { locale: "de" })).toEqual([["Gestern", ["late"]]]);
  });

  it("counts a time in the future as today", () => {
    expect(group([{ title: "soon", timestamp: now + 48 * HOUR }])).toEqual([
      ["Today", ["soon"]],
    ]);
  });
});

it("limits all groups together and keeps their totals", () => {
  const groups = [
    { key: "a", messages: [1, 2] },
    { key: "b", messages: [3, 4, 5] },
    { key: "c", messages: [6] },
  ];
  expect(limitGroups(groups as never, 3)).toEqual([
    { key: "a", messages: [1, 2], total: 2 },
    { key: "b", messages: [3], total: 3 },
  ]);
});

it("adds the date to the time only where no heading has it", () => {
  const time = (hours: number, withDate: boolean) =>
    messageTime(now - hours * HOUR, { ...options, withDate }).replaceAll(
      "\u202F",
      " ",
    );
  expect(time(1, true)).toBe("8:00 AM");
  expect(time(20, true)).toMatch(/^Dec 20\b.+\b1:00 PM$/);
  expect(time(20, false)).toBe("1:00 PM");
});
