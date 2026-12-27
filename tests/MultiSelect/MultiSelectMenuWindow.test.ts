import { render, screen, waitFor } from "@testing-library/svelte";
import { flushMacrotask } from "../utils/flush-macrotask";
import { stubPerOptionResizeObserver } from "../utils/stub-per-option-resize-observer";
import { user } from "../utils/user";
import MeasuredMultiSelect from "./MultiSelectMeasured.test.svelte";
import { optionTexts } from "./helpers";

/**
 * The menu window wiring every list box shares is in
 * tests/ListBox/family/menu-window-wiring.test.ts. What is left here is that
 * the identity key this component supplies is the one its collection needs,
 * every check rebuilding those options. The checkbox staying with the first
 * line of its label, and the select-all separator surviving, are asserted in
 * e2e/reflow.test.ts.
 */

/**
 * The select-all row is far taller than the options, so what shows just past
 * it depends on measured offsets, not one assumed height.
 */
const UNEVEN_TALL = 400;
const UNEVEN_SHORT = 40;
const unevenItems = [
  { id: "all", text: "Select all", height: UNEVEN_TALL, isSelectAll: true },
  ...Array.from({ length: 10 }, (_, index) => ({
    id: String(index),
    text: `Item ${index + 1}`,
    height: UNEVEN_SHORT,
  })),
];

/**
 * Narrow enough that only the options on screen are ever measured, wide enough
 * that the select-all row stays rendered from a scroll position below it.
 */
const partlyWindowed = {
  threshold: 1,
  itemHeight: 40,
  containerHeight: 200,
  overscan: 1,
};

function field() {
  return screen.getByRole("combobox");
}

function menu() {
  return screen.getByRole("listbox");
}

function menuScrollSpacer() {
  return menu().querySelector<HTMLElement>(":scope > div");
}

/** The spacer's height is the menu's whole scrollable length. */
function menuScrollHeight() {
  return menuScrollSpacer()?.style.height;
}

/**
 * Animation frames this suite runs itself. The height measurer reports each
 * batch on a frame, and each batch can render options the last one did not
 * cover, so offsets settle over a chain of frames. Driving them by hand makes
 * "settled" mean no frame is pending, however slow the machine.
 */
const frames = new Map<number, FrameRequestCallback>();
let nextFrame = 1;

function stubAnimationFrames() {
  frames.clear();
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    const id = nextFrame++;
    frames.set(id, callback);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => {
    frames.delete(id);
  });
}

/** Run frames until measurement stops asking for one. */
async function settleMeasurement() {
  for (let pass = 0; pass < 50; pass++) {
    // eslint-disable-next-line no-await-in-loop -- each frame's render must land before the next is judged
    await flushMacrotask();
    if (frames.size === 0) return;
    const pending = [...frames.values()];
    frames.clear();
    for (const callback of pending) callback(performance.now());
  }
  throw new Error("Measurement kept asking for frames");
}

describe("MultiSelect menu window: the collection it measures", () => {
  beforeEach(() => {
    stubPerOptionResizeObserver();
    stubAnimationFrames();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("supplies the identity key its rebuilt collection needs", async () => {
    render(MeasuredMultiSelect, {
      props: {
        items: unevenItems,
        virtualize: partlyWindowed,
        wrapOptions: true,
      },
    });

    await user.click(field());
    await waitFor(() => {
      expect(optionTexts().length).toBeGreaterThan(1);
    });
    // Scroll only once measured: later corrections keep what is on screen, so
    // a scroll against assumed heights would stay in the wrong place.
    await settleMeasurement();

    // Just past the tall select-all row.
    const scroller = menu();
    scroller.scrollTop = UNEVEN_TALL;
    scroller.dispatchEvent(new Event("scroll"));
    await waitFor(() => {
      expect(optionTexts()[1]).toBe("Item 1");
    });
    await settleMeasurement();
    const settled = {
      scrollHeight: menuScrollHeight(),
      scrollTop: scroller.scrollTop,
      texts: optionTexts(),
    };
    expect(settled.texts[0]).toBe("Select all");

    // Select-all rebuilds every option but keeps the ids, so the heights and
    // the scroll position must hold.
    await user.click(screen.getByText("Select all"));

    await waitFor(() => {
      expect(screen.getByLabelText("Item 1")).toBeChecked();
    });
    await settleMeasurement();
    expect(optionTexts()).toEqual(settled.texts);
    expect(menuScrollHeight()).toBe(settled.scrollHeight);
    expect(scroller.scrollTop).toBe(settled.scrollTop);
  });
});
