export type OptionLines = {
  disabled?: boolean;
  description?: string;
  disabledReason?: string;
};

/** The second line of an option: why it can't be picked, or its description. */
export function secondLine(item: OptionLines): string | undefined;

/** Why an option can't be picked, when the item says so. */
export function disabledReason(
  item: OptionLines | undefined,
): string | undefined;

/** Whether an option has a second line, which makes every option taller. */
export function hasSecondLine(items: ReadonlyArray<OptionLines>): boolean;
