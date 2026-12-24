import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { tick } from "svelte";
import { stubViewport } from "../utils/match-media";
import NotificationQueueTest from "./NotificationQueue.test.svelte";

type Toast = Parameters<NonNullable<NotificationQueueTest["queue"]>["add"]>[0];

const inView = () =>
  Array.from(
    document.querySelectorAll<HTMLElement>(
      ".bx--toast-notification:not([data-queue-overflow])",
    ),
    (toast) =>
      toast.querySelector(".bx--toast-notification__title")?.textContent,
  );
const more = () => document.querySelector(".bx--notification-queue__more");

async function setup(toasts: Toast[], props: Record<string, unknown> = {}) {
  const { component } = render(NotificationQueueTest, {
    props: {
      position: "bottom-end" as const,
      maxNotifications: 2,
      moreText: (count: number) => `${count} more`,
      ...props,
    },
  });
  const { queue } = component;
  assert(queue);
  for (const toast of toasts) queue.add(toast);
  await tick();
  return queue;
}

describe("NotificationQueue with moreText", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("counts the toasts over the limit and shows one when another goes", async () => {
    const queue = await setup([
      { id: "a", title: "A" },
      { id: "b", title: "B" },
      { id: "c", title: "C" },
    ]);
    expect(inView()).toEqual(["B", "C"]);
    expect(more()).toHaveTextContent("1 more");
    expect(more()?.nextElementSibling).toHaveTextContent("A");

    queue.remove("c");
    await tick();
    expect(inView()).toEqual(["A", "B"]);
    expect(more()).not.toBeInTheDocument();
  });

  it("puts the line after the toasts at the top", async () => {
    await setup([{ title: "A" }, { title: "B" }, { title: "C" }], {
      position: "top-end",
    });

    expect(inView()).toEqual(["C", "B"]);
    expect(more()).toBe(screen.getByRole("region").lastElementChild);
  });

  it("shows toasts with an action before newer ones", async () => {
    const queue = await setup([
      { id: "a", title: "A", action: { label: "Undo" } },
      { id: "b", title: "B" },
      { id: "c", title: "C" },
    ]);
    expect(inView()).toEqual(["A", "C"]);

    queue.update("b", { action: { label: "Try again" } });
    await tick();
    expect(inView()).toEqual(["A", "B"]);
  });

  it("stops the time of a toast that waits", async () => {
    const queue = await setup([{ id: "a", title: "A", timeout: 1000 }]);
    vi.advanceTimersByTime(600);
    queue.add({ id: "b", title: "B" });
    queue.add({ id: "c", title: "C" });
    await tick();
    vi.advanceTimersByTime(5000);
    await tick();
    expect(more()).toHaveTextContent("1 more");

    queue.remove("c");
    await tick();
    vi.advanceTimersByTime(399);
    await tick();
    expect(inView()).toEqual(["A", "B"]);
    vi.advanceTimersByTime(1);
    await tick();
    expect(inView()).toEqual(["B"]);
  });

  it("is a button only with onMore", async () => {
    const onMore = vi.fn();
    await setup([{ title: "A" }, { title: "B" }, { title: "C" }], { onMore });
    await fireEvent.click(screen.getByRole("button", { name: "1 more" }));

    expect(onMore).toHaveBeenCalledOnce();
  });

  it("brings the next toasts once the pointer closed all in view", async () => {
    await setup([{ title: "A" }, { title: "B" }, { title: "C" }]);
    const region = screen.getByRole("region");
    await fireEvent.pointerEnter(region);

    const close = (title: string) => {
      const toast = screen
        .getByText(title)
        .closest<HTMLElement>(".bx--toast-notification");
      assert(toast);
      return fireEvent.click(within(toast).getByRole("button"));
    };
    await close("C");
    await close("B");
    await tick();

    expect(inView()).toEqual(["A"]);
  });

  it("shows one on a phone", async () => {
    stubViewport(390);
    await setup([{ title: "A" }, { title: "B" }]);

    expect(inView()).toEqual(["B"]);
    expect(more()).toHaveTextContent("1 more");
  });
});
