import {
  rovingFocus,
  type RovingFocusOptions,
} from "../../src/utils/roving-focus.js";

type Options = RovingFocusOptions<HTMLElement>;

function setup(count: number, options: Partial<Options> = {}) {
  const container = document.createElement("div");
  const items = Array.from({ length: count }, (_, i) => {
    const button = document.createElement("button");
    button.setAttribute("role", "option");
    button.textContent = `Item ${i}`;
    container.appendChild(button);
    return button;
  });
  document.body.appendChild(container);

  let active = 0;
  const onMove = vi.fn((index: number) => {
    active = index;
  });

  const action = rovingFocus(container, {
    selector: "[role='option']",
    getActiveIndex: () => active,
    onMove,
    ...options,
  });

  return {
    container,
    items,
    onMove,
    action,
    setActive: (index: number) => {
      active = index;
    },
  };
}

function keydown(target: Element, key: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, ...init });
  const preventDefault = vi.spyOn(event, "preventDefault");
  target.dispatchEvent(event);
  return { event, preventDefault };
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("rovingFocus", () => {
  it("ArrowRight moves to the next index", () => {
    const { items, onMove } = setup(3);
    keydown(items[0], "ArrowRight");
    expect(onMove).toHaveBeenCalledWith(1, expect.any(KeyboardEvent));
  });

  it("ArrowLeft wraps from the first item to the last", () => {
    const { items, onMove } = setup(3);
    keydown(items[0], "ArrowLeft");
    expect(onMove).toHaveBeenCalledWith(2, expect.any(KeyboardEvent));
  });

  it("swaps ArrowLeft and ArrowRight while `rtl` returns true", () => {
    let rtl = true;
    const { items, onMove } = setup(3, { rtl: () => rtl });
    keydown(items[0], "ArrowLeft");
    expect(onMove).toHaveBeenLastCalledWith(1, expect.any(KeyboardEvent));
    keydown(items[1], "ArrowRight");
    expect(onMove).toHaveBeenLastCalledWith(0, expect.any(KeyboardEvent));

    // Read on each key, not once.
    rtl = false;
    keydown(items[0], "ArrowRight");
    expect(onMove).toHaveBeenLastCalledWith(1, expect.any(KeyboardEvent));
  });

  it("keeps Up/Down and Home/End when `rtl` returns true", () => {
    const { items, onMove } = setup(3, {
      orientation: "both",
      rtl: () => true,
    });
    keydown(items[0], "ArrowDown");
    expect(onMove).toHaveBeenLastCalledWith(1, expect.any(KeyboardEvent));
    keydown(items[1], "End");
    expect(onMove).toHaveBeenLastCalledWith(2, expect.any(KeyboardEvent));
    keydown(items[2], "Home");
    expect(onMove).toHaveBeenLastCalledWith(0, expect.any(KeyboardEvent));
  });

  it("horizontal orientation ignores ArrowUp/ArrowDown", () => {
    const { items, onMove } = setup(3);
    keydown(items[0], "ArrowDown");
    keydown(items[0], "ArrowUp");
    expect(onMove).not.toHaveBeenCalled();
  });

  it("vertical orientation uses ArrowDown/ArrowUp, not Left/Right", () => {
    const { items, onMove } = setup(3, { orientation: "vertical" });
    keydown(items[0], "ArrowDown");
    expect(onMove).toHaveBeenCalledWith(1, expect.any(KeyboardEvent));

    onMove.mockClear();
    keydown(items[0], "ArrowRight");
    expect(onMove).not.toHaveBeenCalled();
  });

  it("both orientation handles all four arrow keys", () => {
    const { items, onMove } = setup(3, { orientation: "both" });
    keydown(items[0], "ArrowRight");
    keydown(items[0], "ArrowDown");
    expect(onMove).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["Home", 2, 0],
    ["End", 0, 2],
  ])("%s from %i lands on %i and calls preventDefault", (key, from, to) => {
    const { items, onMove, setActive } = setup(3);
    setActive(from);
    const { preventDefault } = keydown(items[from], key);
    expect(onMove).toHaveBeenCalledWith(to, expect.any(KeyboardEvent));
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it.each(["altKey", "ctrlKey", "metaKey"])(
    "leaves Home and End with %s held to the browser",
    (modifier) => {
      const { items, onMove, setActive } = setup(3);
      setActive(1);
      for (const key of ["Home", "End"]) {
        const { preventDefault } = keydown(items[1], key, {
          [modifier]: true,
        });
        expect(preventDefault).not.toHaveBeenCalled();
      }
      expect(onMove).not.toHaveBeenCalled();
    },
  );

  it("arrow keys do not call preventDefault", () => {
    const { items } = setup(3);
    const { preventDefault } = keydown(items[0], "ArrowRight");
    expect(preventDefault).not.toHaveBeenCalled();
  });

  it("skipDisabled skips disabled items", () => {
    const { items, onMove } = setup(3, { skipDisabled: true });
    items[1].disabled = true;
    keydown(items[0], "ArrowRight");
    expect(onMove).toHaveBeenCalledWith(2, expect.any(KeyboardEvent));
  });

  it("without skipDisabled, navigation lands on a disabled item", () => {
    const { items, onMove } = setup(3);
    items[1].disabled = true;
    keydown(items[0], "ArrowRight");
    expect(onMove).toHaveBeenCalledWith(1, expect.any(KeyboardEvent));
  });

  it("ignores keydown outside the selector", () => {
    const { container, onMove } = setup(3);
    const stray = document.createElement("input");
    container.appendChild(stray);
    keydown(stray, "ArrowRight");
    expect(onMove).not.toHaveBeenCalled();
  });

  it("ArrowRight on the container moves to the next index", () => {
    const { container, onMove } = setup(3);
    keydown(container, "ArrowRight");
    expect(onMove).toHaveBeenCalledWith(1, expect.any(KeyboardEvent));
  });

  it("wrap: false clamps at the ends instead of wrapping", () => {
    const { items, onMove, setActive } = setup(3, { wrap: false });
    setActive(2);
    keydown(items[2], "ArrowRight");
    expect(onMove).toHaveBeenCalledWith(2, expect.any(KeyboardEvent));
  });

  it("focusOnMove focuses the resolved item", () => {
    const { items } = setup(3, { focusOnMove: true });
    keydown(items[0], "ArrowRight");
    expect(document.activeElement).toBe(items[1]);
  });

  it("getItems sets the item list and count", () => {
    const { items, onMove, setActive } = setup(4, {
      getItems: () => {
        const all = Array.from(
          document.querySelectorAll<HTMLElement>("[role='option']"),
        );
        return all.slice(0, 3);
      },
    });
    setActive(2);
    keydown(items[2], "ArrowRight");
    expect(onMove).toHaveBeenCalledWith(0, expect.any(KeyboardEvent));
  });

  it("itemsOnly ignores keydown from matching elements outside getItems", () => {
    const { items, onMove } = setup(4, {
      itemsOnly: true,
      getItems: () => items.slice(0, 3),
    });
    keydown(items[3], "ArrowRight");
    expect(onMove).not.toHaveBeenCalled();

    keydown(items[0], "ArrowRight");
    expect(onMove).toHaveBeenCalledWith(1, expect.any(KeyboardEvent));
  });

  it("destroy removes the keydown listener", () => {
    const { items, onMove, action } = setup(3);
    action.destroy();
    keydown(items[0], "ArrowRight");
    expect(onMove).not.toHaveBeenCalled();
  });
});

describe("rovingFocus grid orientation", () => {
  it("moves Up and Down by layout and Left and Right in order", () => {
    const { items, onMove, setActive } = setup(6, { orientation: "grid" });
    // Two rows of three.
    items.forEach((item, i) => {
      const top = Math.floor(i / 3) * 50;
      const left = (i % 3) * 50;
      vi.spyOn(item, "getBoundingClientRect").mockReturnValue(
        DOMRect.fromRect({ x: left, y: top, width: 50, height: 50 }),
      );
    });

    setActive(1);
    keydown(items[1], "ArrowDown");
    expect(onMove).toHaveBeenLastCalledWith(4, expect.any(KeyboardEvent));

    setActive(2);
    keydown(items[2], "ArrowRight");
    expect(onMove).toHaveBeenLastCalledWith(3, expect.any(KeyboardEvent));
  });
});

describe("rovingFocus nested orientation", () => {
  /** Items named by group, such as "a" for the thing and "a1" for one at it. */
  function setupNested(names: string[], options: Partial<Options> = {}) {
    const result = setup(names.length, {
      orientation: "nested",
      groupOf: (item) => item.dataset.name?.[0],
      focusOnMove: true,
      ...options,
    });
    names.forEach((name, i) => {
      result.items[i].dataset.name = name;
    });
    const press = (from: string, key: string) => {
      const index = names.indexOf(from);
      result.setActive(index);
      result.items[index].focus();
      keydown(result.items[index], key);
      return (document.activeElement as HTMLElement).dataset.name;
    };
    return { ...result, press };
  }

  // The ones at a thing don't have to follow it in the DOM.
  const names = ["a", "b", "c", "b1", "b2", "a1"];

  it.each([
    ["b1", "ArrowDown", "c"],
    ["b1", "ArrowUp", "a"],
    ["a1", "ArrowDown", "b"],
    ["b", "ArrowRight", "b1"],
    ["b1", "ArrowLeft", "b"],
    ["b2", "Home", "a"],
    ["b2", "End", "c"],
    ["c", "ArrowDown", "a"],
    ["b2", "ArrowRight", "b"],
  ])("from %s, %s goes to %s", (from, key, to) => {
    expect(setupNested(names).press(from, key)).toBe(to);
  });

  it("stops at the ends with `wrap: false`", () => {
    const { press } = setupNested(names, { wrap: false });
    expect(press("c", "ArrowDown")).toBe("c");
    expect(press("b2", "ArrowRight")).toBe("b2");
    expect(press("a", "ArrowLeft")).toBe("a");
  });

  it("goes to the first enabled item of a group with `skipDisabled`", () => {
    const { items, press } = setupNested(names, { skipDisabled: true });
    items[1].disabled = true;
    items[2].disabled = true;
    expect(press("a", "ArrowDown")).toBe("b1");
    expect(press("b1", "ArrowDown")).toBe("a");
  });

  it("mirrors Left and Right by the direction of the element", () => {
    const { container, press } = setupNested(names);
    container.dir = "rtl";
    expect(press("b", "ArrowLeft")).toBe("b1");
    expect(press("b1", "ArrowRight")).toBe("b");
  });

  it("leaves a key alone that an item used, or that is typed in one", () => {
    const { items, onMove } = setupNested(names);
    const input = document.createElement("input");
    items[1].append(input);
    keydown(input, "ArrowDown");
    items[0].addEventListener("keydown", (event) => event.preventDefault());
    items[0].dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowDown",
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(onMove).not.toHaveBeenCalled();
    expect(keydown(items[1], "ArrowDown").preventDefault).toHaveBeenCalled();
  });
});

describe("rovingFocus manageTabindex", () => {
  const settled = () => new Promise((resolve) => setTimeout(resolve));
  const stops = (container: Element) =>
    Array.from(container.children, (item) => item.getAttribute("tabindex"));

  it("keeps one tab stop, which follows the focus", async () => {
    const { container, items } = setup(3, {
      manageTabindex: true,
      getActiveIndex: () => 1,
    });
    expect(stops(container)).toEqual(["-1", "0", "-1"]);

    keydown(items[1], "ArrowRight");
    expect(items[2]).toHaveFocus();
    expect(stops(container)).toEqual(["-1", "-1", "0"]);

    items[0].focus();
    container.append(document.createElement("button"));
    container.lastElementChild?.setAttribute("role", "option");
    await settled();
    expect(stops(container)).toEqual(["0", "-1", "-1", "-1"]);
  });

  it("gives the focus of a removed item to its group, then the one before", async () => {
    const { container, items } = setup(5, {
      manageTabindex: true,
      orientation: "nested",
      groupOf: (item) => item.dataset.name,
    });
    ["a", "b", "b", "b", "c"].forEach((name, i) => {
      items[i].dataset.name = name;
    });
    items[3].focus();
    items[3].remove();
    await settled();
    expect(items[1]).toHaveFocus();

    items[1].remove();
    items[2].remove();
    await settled();
    expect(items[0]).toHaveFocus();
    expect(stops(container)).toEqual(["0", "-1"]);
  });

  it("keeps the focus on an item that moves in the DOM", async () => {
    const { container, items } = setup(3, { manageTabindex: true });
    items[0].focus();
    container.append(items[0]);
    await settled();
    expect(items[0]).toHaveFocus();
  });

  it("doesn't take the focus when it had left the list", async () => {
    const { items } = setup(3, { manageTabindex: true });
    items[0].focus();
    items[0].blur();
    await settled();
    items[0].remove();
    await settled();
    expect(document.body).toHaveFocus();
    expect(items[1]).toHaveAttribute("tabindex", "0");
  });

  it("moves the tab stop off an item that is disabled", async () => {
    const { container, items } = setup(3, {
      manageTabindex: true,
      skipDisabled: true,
      getActiveIndex: () => 1,
    });
    items[1].disabled = true;
    await settled();
    expect(stops(container)).toEqual(["0", "-1", "-1"]);
  });
});
