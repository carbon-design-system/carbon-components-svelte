export function inputsBelow(
  node: HTMLElement,
  key: string,
): {
  update(next: string): void;
  destroy(): void;
};
