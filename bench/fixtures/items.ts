// The texts are scrambled: `Item ${i}` would already be in the order the
// default sort gives, and hide what sorting costs.
export function buildItems(count: number) {
  const items = [];
  for (let i = 0; i < count; i++) {
    items.push({ id: String(i), text: `Item ${(i * 37) % count}` });
  }
  return items;
}
