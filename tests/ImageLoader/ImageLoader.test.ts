import { render, screen } from "@testing-library/svelte";
import ImageLoaderComponent from "carbon-components-svelte/ImageLoader/ImageLoader.svelte";
import { tick } from "svelte";
import { stubIntersectionObserver } from "../utils/intersection-observer-mock";
import { isSvelte5 } from "../utils/svelte-version";
import ImageLoader from "./ImageLoader.test.svelte";
import ImageLoaderLazyToggle from "./ImageLoaderLazyToggle.test.svelte";
import { settlePreload, stubPreloader, visibleImg } from "./preloader";

const validImageSrc =
  "https://upload.wikimedia.org/wikipedia/commons/5/51/IBM_logo.svg";

let preloads: HTMLImageElement[];

/** Settle every preload started for `src`. */
const settle = (src: string, outcome: "onload" | "onerror") =>
  Promise.all(
    preloads
      .filter((img) => img.getAttribute("src") === src)
      .map((img) => settlePreload(img, outcome)),
  );

/** The duration of the last Web Animation started. */
const lastDuration = (animate: { mock: { lastCall?: unknown[] } }) =>
  (animate.mock.lastCall?.[1] as KeyframeAnimationOptions | undefined)
    ?.duration;

describe("ImageLoader", () => {
  beforeEach(() => {
    preloads = stubPreloader();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("shows the loading slot, then the image once loaded", async () => {
    render(ImageLoader);

    const wrapper = screen.getByTestId("loader-with-slots");
    expect(screen.getByTestId("loading-state")).toBeInTheDocument();
    expect(visibleImg(wrapper)).toBeUndefined();

    await settle(validImageSrc, "onload");

    expect(screen.queryByTestId("loading-state")).not.toBeInTheDocument();
    const img = visibleImg(wrapper);
    expect(img).toBeVisible();
    expect(img).toHaveAttribute("src", validImageSrc);
    expect(img).toHaveAttribute("alt", "IBM Logo with slots");
    expect(wrapper.querySelectorAll("img")).toHaveLength(1);
  });

  it("shows the error slot and no image on error", async () => {
    render(ImageLoader);

    const wrapper = screen.getByTestId("error-loader");
    await settle("https://invalid-url/nonexistent.png", "onerror");

    expect(screen.getByTestId("error-message")).toHaveTextContent(
      "Failed to load image",
    );
    expect(wrapper.querySelector("img")).toBeNull();
  });

  // Svelte 4 and 3 run transitions as CSS animations, so only Svelte 5's
  // Web Animations calls expose the duration.
  it.skipIf(!isSvelte5)("fades the image in only with fadeIn", async () => {
    const animate = vi.spyOn(Element.prototype, "animate");

    const { container, rerender } = render(ImageLoaderComponent, {
      props: { src: validImageSrc, alt: "Logo", fadeIn: false },
    });
    await settle(validImageSrc, "onload");
    expect(visibleImg(container)).toHaveAttribute("src", validImageSrc);
    expect(animate).not.toHaveBeenCalled();

    await rerender({ src: "", fadeIn: true });
    await rerender({ src: validImageSrc });
    await settle(validImageSrc, "onload");
    expect(visibleImg(container)).toHaveAttribute("src", validImageSrc);
    await vi.waitFor(() => expect(lastDuration(animate)).toBe(110));
  });

  it.skipIf(!isSvelte5)(
    "transition takes precedence over fadeIn, with token durations",
    async () => {
      const animate = vi.spyOn(Element.prototype, "animate");

      const { container, rerender } = render(ImageLoaderComponent, {
        props: {
          src: validImageSrc,
          alt: "Logo",
          fadeIn: true,
          transition: false,
        },
      });
      await settle(validImageSrc, "onload");
      expect(visibleImg(container)).toHaveAttribute("src", validImageSrc);
      expect(animate).not.toHaveBeenCalled();

      await rerender({
        src: "",
        fadeIn: false,
        transition: { duration: "moderate02" },
      });
      await rerender({ src: validImageSrc });
      await settle(validImageSrc, "onload");
      await vi.waitFor(() => expect(lastDuration(animate)).toBe(240));
    },
  );

  it("supports programmatic image loading", async () => {
    const { component } = render(ImageLoader);
    await tick();
    assert(component.imageLoader);

    const wrapper = screen.getByTestId("programmatic-loader");
    expect(wrapper.querySelector("img")).toBeNull();

    const newSrc = "https://example.com/new-image.jpg";
    component.imageLoader.loadImage(newSrc);

    await settle(newSrc, "onload");

    expect(wrapper.querySelector("img")).toHaveAttribute("src", newSrc);
  });

  it("ignores a superseded image settling after src changes", async () => {
    const { container, rerender } = render(ImageLoaderComponent, {
      props: { src: "a.jpg", alt: "Logo" },
    });
    await rerender({ src: "b.jpg" });

    await settle("a.jpg", "onload");
    expect(visibleImg(container)).toBeUndefined();

    await settle("a.jpg", "onerror");
    expect(container.querySelector("img")).toHaveAttribute("src", "b.jpg");
  });

  it("resets to idle when src is cleared", async () => {
    const { container, rerender } = render(ImageLoaderLazyToggle, {
      props: { src: validImageSrc },
    });
    await settle(validImageSrc, "onload");
    expect(visibleImg(container)).toBeTruthy();

    await rerender({ src: "" });

    expect(container.querySelector("img")).toBeNull();
    expect(screen.queryByTestId("loading-state")).not.toBeInTheDocument();
  });

  it.each(["onload", "onerror"] as const)(
    "clears the previous result when src changes after %s",
    async (outcome) => {
      const { container, rerender } = render(ImageLoaderLazyToggle, {
        props: { src: "a.jpg" },
      });
      await settle("a.jpg", outcome);
      expect(
        outcome === "onload"
          ? visibleImg(container)
          : screen.queryByTestId("error-state"),
      ).toBeTruthy();

      await rerender({ src: "b.jpg" });

      expect(screen.getByTestId("loading-state")).toBeInTheDocument();
      expect(screen.queryByTestId("error-state")).not.toBeInTheDocument();
      expect(visibleImg(container)).toBeUndefined();
    },
  );

  it("shows the error slot inside the aspect ratio", async () => {
    const { container } = render(ImageLoaderLazyToggle, {
      props: { src: "a.jpg", ratio: "16x9" },
    });
    await settle("a.jpg", "onerror");

    const aspectRatio = container.querySelector(".bx--aspect-ratio");
    assert(aspectRatio);
    expect(
      aspectRatio.querySelector('[data-testid="error-state"]'),
    ).toBeInTheDocument();
  });

  it("stops observing the viewport on unmount", () => {
    const { instances } = stubIntersectionObserver();
    const { unmount } = render(ImageLoaderComponent, {
      props: { src: validImageSrc, lazy: true },
    });
    expect(instances[0].elements.size).toBe(1);

    unmount();

    expect(instances[0].elements.size).toBe(0);
  });

  it("dispatches load when the image loads", async () => {
    const load = vi.fn();
    const error = vi.fn();

    render(ImageLoader, { props: { onload: load, onerror: error } });
    await settle(validImageSrc, "onload");

    expect(load).toHaveBeenCalledTimes(1);
    expect(error).not.toHaveBeenCalled();
  });

  it("dispatches error when the image fails to load", async () => {
    const load = vi.fn();
    const error = vi.fn();

    render(ImageLoader, { props: { onload: load, onerror: error } });
    await settle(validImageSrc, "onerror");

    expect(error).toHaveBeenCalledTimes(1);
    expect(load).not.toHaveBeenCalled();
  });

  it("waits for the viewport before loading with lazy", async () => {
    const { instances } = stubIntersectionObserver();
    const { container } = render(ImageLoaderComponent, {
      props: { src: validImageSrc, alt: "Logo", lazy: true },
    });
    const sentinel = container.querySelector("span[aria-hidden]");
    assert(sentinel);
    const trigger = (isIntersecting: boolean) =>
      instances[0].trigger(sentinel, isIntersecting);

    expect(preloads).toHaveLength(0);
    expect(container.querySelector("img")).toHaveAttribute("loading", "lazy");

    trigger(false);
    await tick();
    expect(preloads).toHaveLength(0);

    trigger(true);
    await tick();
    expect(preloads.map((image) => image.src)).toEqual([validImageSrc]);
    expect(container.querySelector("span[aria-hidden]")).toBeNull();
  });

  it.each([
    [undefined, "600px"],
    ["1200px", "1200px"],
  ])("observes with rootMargin %s in lazy mode", (rootMargin, expected) => {
    const { instances } = stubIntersectionObserver();
    render(ImageLoaderComponent, {
      props: { src: validImageSrc, lazy: true, rootMargin },
    });

    expect(instances.map((instance) => instance.options)).toEqual([
      { rootMargin: expected, threshold: 0 },
    ]);
  });

  it("doesn't reload a loaded image when lazy turns on", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const { component, container } = render(ImageLoaderLazyToggle, {
      props: { src: validImageSrc },
    });
    await settle(validImageSrc, "onload");
    expect(preloads).toHaveLength(1);

    component.lazy = true;
    await tick();
    await tick();
    expect(preloads).toHaveLength(1);
    expect(visibleImg(container)).toBeTruthy();
  });
});
