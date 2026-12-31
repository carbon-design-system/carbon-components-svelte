<script>
  /**
   * @extendProps {"../ContainedList/ContainedListItem.svelte"} ContainedListItemProps
   * @restProps {a | button}
   * @slot {{}}
   */

  /**
   * Specify the id of the item, one of the `ids` of the `ListDetail`
   * @type {string | number}
   */
  export let id = "";

  /**
   * Specify the address of the item, so it can open in a new tab. A plain
   * click opens it in the `ListDetail`.
   * @type {string | undefined}
   */
  export let href = undefined;

  import { getContext } from "svelte";
  import { readable } from "svelte/store";
  import ContainedListItem from "../ContainedList/ContainedListItem.svelte";
  import { isModifiedClick } from "../utils/modified-click.js";

  /** @type {import("./ListDetail.svelte").ListDetailContext | undefined} */
  const listDetail = getContext("carbon:ListDetail");
  const selectedId = listDetail?.selectedId ?? readable("");

  /** @param {MouseEvent} event */
  function handleClick(event) {
    if (!listDetail || event.defaultPrevented) return;
    const { target } = $$restProps;
    if (
      href &&
      (isModifiedClick(event) ||
        event.button !== 0 ||
        (target && target !== "_self"))
    ) {
      return;
    }
    event.preventDefault();
    listDetail.open(id);
  }
</script>

<ContainedListItem
  {...$$restProps}
  {href}
  interactive
  selected={id !== "" && $selectedId === String(id)}
  data-list-detail-id={id}
  on:click
  on:click={handleClick}
>
  <slot />
</ContainedListItem>
