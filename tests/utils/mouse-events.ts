import { user } from "./user";

export function mouseHandlers() {
  return {
    onclick: vi.fn(),
    onmouseover: vi.fn(),
    onmouseenter: vi.fn(),
    onmouseleave: vi.fn(),
  };
}

export async function expectMouseEvents(
  element: Element,
  handlers: ReturnType<typeof mouseHandlers>,
) {
  await user.click(element);
  expect(handlers.onclick).toHaveBeenCalled();

  await user.hover(element);
  expect(handlers.onmouseover).toHaveBeenCalled();
  expect(handlers.onmouseenter).toHaveBeenCalled();

  await user.unhover(element);
  expect(handlers.onmouseleave).toHaveBeenCalled();
}
