import { findAllText } from "carbon-components-svelte/utils/find-text.js";

const found = (text: string, query: string) =>
  findAllText(text, query).map(([start, end]) => text.slice(start, end));

it.each([
  ["Error: error", "ERROR", ["Error", "error"]],
  ["aaaa", "aa", ["aa", "aa"]],
  [
    "Zürich, Zu\u0308rich 🏔 zurich",
    "zurich",
    ["Zürich", "Zu\u0308rich", "zurich"],
  ],
  ["über uber", "Über", ["über", "uber"]],
  ["ΟΔΟΣ οδός", "οδοσ", ["ΟΔΟΣ", "οδός"]],
  ["abc", "", []],
])("in %j finds %j", (text, query, expected) => {
  expect(found(text, query)).toEqual(expected);
});
