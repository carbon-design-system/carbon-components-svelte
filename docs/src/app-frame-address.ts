// Stands in for the router of the examples of "App frame".
import { onMount } from "svelte";
import { type Readable, readable, writable } from "svelte/store";

type Changes = Record<string, string>;

export interface Address extends Readable<URLSearchParams> {
  /** The address with some parameters changed, for a link. `""` removes one. */
  with(changes: Changes): string;
  /** Goes to an address. The browser's Back returns to this one. */
  go(search: string): void;
  /** Changes the address in place, as while someone types. */
  replace(search: string): void;
}

const pageOf = (search: string) => new URLSearchParams(search).get("page");

/**
 * The query parameters of the page. Call it in a component: a click on a link
 * that changes only the parameters then loads no new page.
 */
export function createAddress(): Address {
  if (typeof window === "undefined") {
    const { subscribe } = readable(new URLSearchParams());
    return { subscribe, with: () => "?", go: () => {}, replace: () => {} };
  }

  const params = writable(new URLSearchParams(window.location.search));
  const read = () => params.set(new URLSearchParams(window.location.search));

  const address: Address = {
    subscribe: params.subscribe,
    with(changes) {
      const next = new URLSearchParams(window.location.search);
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      return `?${next}`;
    },
    go(search) {
      history.pushState(null, "", search || window.location.pathname);
      read();
    },
    replace(search) {
      history.replaceState(history.state, "", search);
      read();
    },
  };

  function follow(event: MouseEvent) {
    if (event.defaultPrevented || event.button !== 0) return;
    // Leave a click that opens a new tab to the browser.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    const link = (event.target as Element).closest("a");
    if (!link?.getAttribute("href")?.startsWith("?")) return;
    if (link.target || link.download) return;
    event.preventDefault();
    if (link.search === window.location.search) return;
    const leavesPage = pageOf(link.search) !== pageOf(window.location.search);
    address.go(link.search);
    // Another page starts at the top. After a Back, the browser scrolls.
    if (leavesPage) window.scrollTo(0, 0);
  }

  onMount(() => {
    window.addEventListener("click", follow);
    window.addEventListener("popstate", read);
    return () => {
      window.removeEventListener("click", follow);
      window.removeEventListener("popstate", read);
    };
  });

  return address;
}
