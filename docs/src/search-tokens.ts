import type { SearchToken } from "./search-names";
import {
  colorGroups,
  type ColorRow,
  componentGroups,
  remToPx,
  scaleGroups,
  type TokenGroup,
  typeGroups,
} from "./token-reference";

const toColors = (group: TokenGroup<ColorRow>): SearchToken[] =>
  group.rows.map(({ name, values }) => ({
    name,
    group: group.id,
    colors: values,
  }));

/** Every token of the tokens page, in the page's order. */
export const SEARCH_TOKENS: SearchToken[] = [
  ...colorGroups.flatMap(toColors),
  ...componentGroups.flatMap(toColors),
  ...typeGroups.flatMap((group) =>
    group.rows.map(({ name, style }) => {
      const px = remToPx(style["font-size"] ?? "");
      return {
        name,
        group: group.id,
        value: px ?? style["font-size"],
        px,
      };
    }),
  ),
  ...scaleGroups.flatMap((group) =>
    group.rows.map(({ name, value }) => {
      const px = remToPx(value);
      return { name, group: group.id, value: px ?? value, px };
    }),
  ),
];
