// @ts-check
import { isImeComposition } from "../utils/ime-composition.js";

const CHEVRON =
  '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 11L3 6 3.7 5.3 8 9.6 12.3 5.3 13 6z"/></svg>';

/** Cells to a row. */
const ROW = 3;

/** @param {Date} date */
const monthIndex = (date) => date.getFullYear() * 12 + date.getMonth();
/** @param {number} index */
const monthDate = (index) => new Date(Math.floor(index / 12), index % 12, 1);

/**
 * @param {import("./calendar-month-select.js").MonthSelectHost} host
 * @returns {import("./calendar-month-select.js").MonthSelect}
 */
export function createMonthSelect(host) {
  /** @type {"days" | "months" | "years"} */
  let view = "days";
  /** The year whose months show, or one of the years that show. */
  let year = 0;
  /** Which of the months beside each other the choice is for. */
  let panel = 0;
  /** @type {HTMLButtonElement[]} */
  let headings = [];

  const grid = document.createElement("div");
  grid.className = "bx--date-picker__month-select";
  grid.setAttribute("role", "group");

  const shown = () => host.shownMonth() + panel;
  // Twelve years around a decade, as in the year picker.
  const firstYear = () => year - (year % 10) - 1;

  function title() {
    if (view === "months") return String(year);
    return `${firstYear()} – ${firstYear() + 11}`;
  }

  function bounds() {
    const { min, max } = host.bounds();
    return {
      from: min ? monthIndex(min) : Number.NEGATIVE_INFINITY,
      to: max ? monthIndex(max) : Number.POSITIVE_INFINITY,
    };
  }

  /**
   * The year or years an arrow goes to, unless they are out of bounds.
   * @param {-1 | 1} direction
   */
  function neighbor(direction) {
    const months = view === "months";
    const first = months ? year : firstYear();
    const last = months ? year : first + 11;
    const { from, to } = bounds();
    if (direction < 0 ? first * 12 <= from : last * 12 + 11 >= to) {
      return undefined;
    }
    const by = direction * (months ? 1 : 10);
    return months ? String(year + by) : `${first + by} – ${last + by}`;
  }

  function cells() {
    return Array.from({ length: 12 }, (_, i) => {
      if (view === "months") {
        const from = year * 12 + i;
        return {
          text: host.monthNames()[i],
          label: host.monthTitle(new Date(year, i, 1)),
          from,
          to: from,
        };
      }
      const from = (firstYear() + i) * 12;
      const text = String(firstYear() + i);
      return { text, label: text, from, to: from + 11 };
    });
  }

  function render() {
    const choosing = view !== "days";
    host.container.classList.toggle(
      "bx--date-picker__calendar--choosing",
      choosing,
    );
    headings.forEach((heading, i) => {
      const [month] = heading.children;
      month.textContent = choosing
        ? title()
        : host.monthTitle(monthDate(host.shownMonth() + i));
      heading.setAttribute("aria-expanded", String(choosing));
    });
    if (!choosing) {
      grid.replaceChildren();
      return;
    }

    const { from, to } = bounds();
    const now = monthIndex(host.now());
    grid.setAttribute("aria-label", title());
    grid.replaceChildren(
      ...cells().map((cell) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "bx--date-picker__month-option";
        button.textContent = cell.text;
        button.setAttribute("aria-label", cell.label);
        button.tabIndex = -1;
        const isShown = shown() >= cell.from && shown() <= cell.to;
        button.setAttribute("aria-pressed", String(isShown));
        if (now >= cell.from && now <= cell.to) {
          button.setAttribute("aria-current", "date");
        }
        if (cell.to < from || cell.from > to) {
          button.setAttribute("aria-disabled", "true");
        }
        return button;
      }),
    );
    currentCell().tabIndex = 0;

    host.setArrows({ previous: neighbor(-1), next: neighbor(1) });
    host.announce(title());
  }

  function currentCell() {
    return /** @type {HTMLButtonElement} */ (
      grid.querySelector("[aria-pressed=true]") ?? grid.firstElementChild
    );
  }

  /** @param {-1 | 1} direction */
  function step(direction) {
    if (view === "days") return false;
    if (!neighbor(direction)) return true;
    year += direction * (view === "months" ? 1 : 10);
    render();
    return true;
  }

  function close() {
    if (view === "days") return;
    view = "days";
    host.redraw();
  }

  /** @param {EventTarget | null} target */
  function press(target) {
    if (!(target instanceof Element)) return;
    const heading = target.closest("button");
    const index = heading ? headings.indexOf(heading) : -1;
    if (index !== -1) {
      if (view === "days") {
        panel = index;
        year = Math.floor(shown() / 12);
      }
      view = view === "months" ? "years" : "months";
      render();
      currentCell().focus();
      return;
    }
    const cell = target.closest(".bx--date-picker__month-option");
    if (!cell || cell.hasAttribute("aria-disabled")) return;
    const chosen = cells()[[...grid.children].indexOf(cell)];
    if (view === "years") {
      view = "months";
      year = chosen.from / 12;
      render();
      currentCell().focus();
      return;
    }
    view = "days";
    host.showMonth(chosen.from - panel);
    if (!host.focusMonth(chosen.from)) headings[panel]?.focus();
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    if (event.key === "Escape") {
      if (view === "days" || isImeComposition(event)) return;
      event.preventDefault();
      event.stopPropagation();
      close();
      headings[panel]?.focus();
      return;
    }
    if (event.key === "Tab") return;
    // The calendar takes Enter as a pick, and the arrows as a move by days.
    event.stopPropagation();

    const options = /** @type {HTMLElement[]} */ ([...grid.children]);
    const index = options.indexOf(/** @type {HTMLElement} */ (event.target));
    if (index === -1) return;
    const page = { PageUp: -1, PageDown: 1 }[event.key];
    const move = {
      ArrowLeft: host.isRtl() ? 1 : -1,
      ArrowRight: host.isRtl() ? -1 : 1,
      ArrowUp: -ROW,
      ArrowDown: ROW,
      Home: -index,
      End: options.length - 1 - index,
    }[event.key];
    if (page === undefined && move === undefined) return;
    event.preventDefault();
    let next = index + (move ?? 0);
    const outside = next < 0 ? -1 : next >= options.length ? 1 : 0;
    if (outside && !neighbor(outside)) return;
    if (page !== undefined) {
      step(/** @type {-1 | 1} */ (page));
    } else if (outside) {
      step(outside);
      // The years of two views overlap by two.
      next -= outside * (view === "months" ? 12 : 10);
    }
    const cell = /** @type {HTMLElement} */ (grid.children[next]);
    currentCell().tabIndex = -1;
    cell.tabIndex = 0;
    cell.focus();
  }

  return {
    grid,
    buildHeading(index) {
      if (index === 0) headings = [];
      const heading = document.createElement("button");
      heading.type = "button";
      heading.className = "bx--date-picker__heading-button";
      heading.innerHTML = `<span></span>${CHEVRON}`;
      headings.push(heading);
      return heading;
    },
    get choosing() {
      return view !== "days";
    },
    render,
    step,
    close,
    press,
    handleKeydown,
  };
}
