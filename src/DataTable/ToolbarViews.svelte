<script>
  /**
   * @template {Record<string, any>} [State=Record<string, any>]
   */

  /** @restProps {div} */

  /**
   * @typedef {"viewLabel" | "viewChanged" | "saveView" | "resetView" | "viewActions" | "saveNewView" | "renameView" | "deleteView" | "copyViewLink" | "viewLinkCopied" | "viewLinkNotCopied" | "viewName" | "viewNameHelp" | "viewNameEmpty" | "viewNameTaken" | "cancelViewDialog" | "closeViewDialog" | "ownViews" | "sharedViews" | "deleteViewTitle" | "deleteViewBody" | "deleteSharedViewBody" | "viewSaved" | "viewReset" | "viewDeleted"} ToolbarViewsTranslationId
   */

  /**
   * @event change
   * @type {object}
   * @property {"create" | "save" | "rename" | "delete"} type
   * @property {import("./toolbar-views.js").ToolbarView<State>} view - The view that is new, different or gone.
   * @property {ReadonlyArray<import("./toolbar-views.js").ToolbarView<State>>} views
   */

  /**
   * @event select - A view was chosen.
   * @type {object}
   * @property {string} id
   */

  /**
   * Specify the store with the state of the table: a `writable` with an
   * object of plain values, such as the search, the sort and the columns.
   * A view never keeps `page` and `selectedRowIds`.
   * @type {import("svelte/store").Writable<State>}
   */
  export let table;

  /**
   * Specify the views.
   * @bindable writable
   * @type {ReadonlyArray<import("./toolbar-views.js").ToolbarView<State>>}
   */
  export let views = [];

  /**
   * Specify the view in use. Unset, it is the first one. Setting it doesn't
   * change the table, so that a link can open a view with changes.
   * @bindable writable
   * @type {string | undefined}
   */
  export let selectedId = undefined;

  /**
   * The states that weren't saved before another view was chosen, by view.
   * @bindable writable
   * @type {Readonly<Record<string, Partial<State>>>}
   */
  export let drafts = {};

  /**
   * Specify the label of the checkbox that shares a new view, such as
   * "Share with Finance". Unset, there is none.
   * @type {string | undefined}
   */
  export let shareText = undefined;

  /**
   * Specify a function that returns the link that "Copy link" copies.
   * Unset, there is no such action.
   * @type {((state: State, view: import("./toolbar-views.js").ToolbarView<State> | undefined) => string) | undefined}
   */
  export let linkTo = undefined;

  /** Default translation ids */
  export const translationIds = /** @type {const} */ ({
    viewLabel: "viewLabel",
    viewChanged: "viewChanged",
    saveView: "saveView",
    resetView: "resetView",
    viewActions: "viewActions",
    saveNewView: "saveNewView",
    renameView: "renameView",
    deleteView: "deleteView",
    copyViewLink: "copyViewLink",
    viewLinkCopied: "viewLinkCopied",
    viewLinkNotCopied: "viewLinkNotCopied",
    viewName: "viewName",
    viewNameHelp: "viewNameHelp",
    viewNameEmpty: "viewNameEmpty",
    viewNameTaken: "viewNameTaken",
    cancelViewDialog: "cancelViewDialog",
    closeViewDialog: "closeViewDialog",
    ownViews: "ownViews",
    sharedViews: "sharedViews",
    deleteViewTitle: "deleteViewTitle",
    deleteViewBody: "deleteViewBody",
    deleteSharedViewBody: "deleteSharedViewBody",
    viewSaved: "viewSaved",
    viewReset: "viewReset",
    viewDeleted: "viewDeleted",
  });

  /**
   * Override the texts. Unset, it uses `setTranslateContext`, which receives
   * the same id and `params`, then English.
   * @type {(id: ToolbarViewsTranslationId, params: { name?: string }) => string}
   */
  export let translateWithId = function translateWithId(id, params) {
    return (
      translate?.(id, params) ??
      defaultTranslations[id].replace("{name}", () => params.name ?? "")
    );
  };

  import { createEventDispatcher, getContext, onMount, tick } from "svelte";
  import Button from "../Button/Button.svelte";
  import Checkbox from "../Checkbox/Checkbox.svelte";
  import Dropdown from "../Dropdown/Dropdown.svelte";
  import MenuDivider from "../Menu/MenuDivider.svelte";
  import MenuItem from "../Menu/MenuItem.svelte";
  import MenuButton from "../MenuButton/MenuButton.svelte";
  import Modal from "../Modal/Modal.svelte";
  import Portal from "../Portal/Portal.svelte";
  import Stack from "../Stack/Stack.svelte";
  import Tag from "../Tag/Tag.svelte";
  import TextInput from "../TextInput/TextInput.svelte";
  import { MENU_SIZE_BY_TOOLBAR_SIZE } from "../constants/sizes.js";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { COPY_FEEDBACK_TIMEOUT_MS } from "../utils/copy-feedback.js";
  import { copyText } from "../utils/copy-text.js";
  import { getTranslateContext } from "../utils/translate-context.js";
  import { uniqueId } from "../utils/unique-id.js";
  import { isAsSaved, keptState, stateOfView } from "./toolbar-views.js";

  /** @typedef {import("./toolbar-views.js").ToolbarView<any>} View */

  const dispatch = createEventDispatcher();
  const translate = getTranslateContext();
  const toolbar = getContext("carbon:Toolbar") ?? {};
  /** @type {import("svelte/store").Readable<"xs" | "sm" | "default"> | undefined} */
  const toolbarSize = toolbar.toolbarSize;
  /** @type {import("svelte/store").Readable<boolean> | undefined} */
  const batchActionsActive = toolbar.batchActionsActive;

  /** @type {Record<ToolbarViewsTranslationId, string>} */
  const defaultTranslations = {
    [translationIds.viewLabel]: "View",
    [translationIds.viewChanged]: "Changed",
    [translationIds.saveView]: "Save",
    [translationIds.resetView]: "Reset",
    [translationIds.viewActions]: "View actions",
    [translationIds.saveNewView]: "Save as new view",
    [translationIds.renameView]: "Rename",
    [translationIds.deleteView]: "Delete",
    [translationIds.copyViewLink]: "Copy link",
    [translationIds.viewLinkCopied]: "Link copied",
    [translationIds.viewLinkNotCopied]: "Couldn’t copy the link",
    [translationIds.viewName]: "Name",
    [translationIds.viewNameHelp]: "Keeps the search, sort and columns",
    [translationIds.viewNameEmpty]: "Enter a name",
    [translationIds.viewNameTaken]: "There is already a view named {name}",
    [translationIds.cancelViewDialog]: "Cancel",
    [translationIds.closeViewDialog]: "Close",
    [translationIds.ownViews]: "Yours",
    [translationIds.sharedViews]: "Shared",
    [translationIds.deleteViewTitle]: "Delete {name}?",
    [translationIds.deleteViewBody]: "The table’s data stays.",
    [translationIds.deleteSharedViewBody]:
      "Others lose this view too. The table’s data stays.",
    [translationIds.viewSaved]: "{name} saved",
    [translationIds.viewReset]: "{name} reset",
    [translationIds.viewDeleted]: "{name} deleted",
  };

  /** @type {Record<"xs" | "sm" | "default", "xs" | "sm" | "xl">} */
  const DROPDOWN_SIZE = { xs: "xs", sm: "sm", default: "xl" };
  /** @type {Record<"xs" | "sm" | "default", "xs" | "small" | "default">} */
  const BUTTON_SIZE = { xs: "xs", sm: "small", default: "default" };
  const MAX_NAME_LENGTH = 60;

  /** @type {null | HTMLDivElement} */
  let ref = null;
  /** @type {null | HTMLButtonElement} */
  let actionsRef = null;
  // What the dialog is about stays while it fades out.
  /** @type {"create" | "rename" | "delete"} */
  let dialog = "create";
  let dialogOpen = false;
  /** @type {View | undefined} */
  let dialogView;
  let name = "";
  let isShared = false;
  let problem = "";
  /** @type {null | "viewLinkCopied" | "viewLinkNotCopied"} */
  let copyResult = null;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let copyTimer;

  const announcer = createAnnouncerChannel(() => ref);

  $: size = $toolbarSize ?? "default";
  $: buttonSize = BUTTON_SIZE[size];
  $: view = views.find(({ id }) => id === selectedId) ?? views[0];
  $: changed = !!view && !isAsSaved($table, stateOfView(view, views));
  $: items = views.map(({ id, name, shared }) => ({
    id,
    text: name,
    group:
      shared === undefined
        ? undefined
        : translateWithId(shared ? "sharedViews" : "ownViews", {}),
    hasDraft: id !== view.id && id in drafts,
  }));

  // Such as one that a colleague deleted.
  $: if (dialogOpen && dialog !== "create" && !inDialog(views)) closeDialog();

  /** @param {ReadonlyArray<View>} all */
  function inDialog(all) {
    return all.find(({ id }) => id === dialogView?.id);
  }

  /** @param {Partial<State>} state */
  function apply(state) {
    table.update((current) => {
      const next = { ...current, ...keptState(state) };
      return "page" in current ? { ...next, page: 1 } : next;
    });
  }

  /** @param {string} id */
  function dropDraft(id) {
    const { [id]: _, ...rest } = drafts;
    drafts = rest;
  }

  /** @param {string} id */
  function select(id) {
    const next = views.find((view) => view.id === id);
    if (!next || next.id === view.id) return;
    // Changes wait in their view, so a choice neither loses them nor asks.
    dropDraft(view.id);
    if (changed) drafts = { ...drafts, [view.id]: keptState($table) };
    selectedId = id;
    apply(drafts[id] ?? stateOfView(next, views));
    dispatch("select", { id });
  }

  /**
   * @param {"create" | "save" | "rename" | "delete"} type
   * @param {View} item
   * @param {ReadonlyArray<View>} next
   */
  function commit(type, item, next) {
    views = next;
    announcer.announce(
      translateWithId(type === "delete" ? "viewDeleted" : "viewSaved", {
        name: item.name,
      }),
    );
    dispatch("change", { type, view: item, views });
  }

  /** @param {View} item */
  const replaced = (item) =>
    views.map((view) => (view.id === item.id ? item : view));

  function save() {
    const next = { ...view, state: keptState($table) };
    dropDraft(view.id);
    commit("save", next, replaced(next));
    keepFocus();
  }

  function reset() {
    dropDraft(view.id);
    apply(stateOfView(view, views));
    announcer.announce(translateWithId("viewReset", { name: view.name }));
    keepFocus();
  }

  /** Save and Reset leave with the changes. */
  async function keepFocus() {
    await tick();
    if (!document.activeElement || document.activeElement === document.body) {
      actionsRef?.focus();
    }
  }

  /** @param {"create" | "rename" | "delete"} next */
  function ask(next) {
    name = next === "rename" ? view.name : "";
    isShared = false;
    problem = "";
    dialog = next;
    dialogView = view;
    dialogOpen = true;
  }

  function closeDialog() {
    dialogOpen = false;
  }

  function submitName() {
    const text = name.trim();
    const isRename = dialog === "rename";
    const renamed = isRename ? inDialog(views) : undefined;
    const isTaken = views.some(
      (other) =>
        other.name.toLowerCase() === text.toLowerCase() &&
        other.id !== renamed?.id,
    );
    if (!text || isTaken) {
      problem = translateWithId(text ? "viewNameTaken" : "viewNameEmpty", {
        name: text,
      });
      return;
    }
    closeDialog();
    if (isRename) {
      if (!renamed) return;
      const next = { ...renamed, name: text };
      commit("rename", next, replaced(next));
      return;
    }
    if (view) dropDraft(view.id);
    /** @type {View} */
    const next = { id: uniqueId("view"), name: text, state: keptState($table) };
    if (shareText) next.shared = isShared;
    selectedId = next.id;
    commit("create", next, [...views, next]);
  }

  function remove() {
    const gone = inDialog(views);
    closeDialog();
    if (!gone) return;
    dropDraft(gone.id);
    const rest = views.filter(({ id }) => id !== gone.id);
    if (gone.id === view.id) {
      selectedId = rest[0]?.id;
      if (rest[0]) apply(drafts[rest[0].id] ?? stateOfView(rest[0], rest));
    }
    commit("delete", gone, rest);
  }

  async function copyLink() {
    try {
      await copyText(linkTo?.($table, view) ?? "");
      copyResult = "viewLinkCopied";
    } catch {
      copyResult = "viewLinkNotCopied";
    }
    announcer.announce(translateWithId(copyResult, {}));
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      copyResult = null;
    }, COPY_FEEDBACK_TIMEOUT_MS);
  }

  onMount(() => {
    const disconnect = announcer.connect();
    return () => {
      disconnect();
      clearTimeout(copyTimer);
    };
  });
</script>

<div
  bind:this={ref}
  {...$$restProps}
  class={["bx--toolbar-views", $$restProps.class].filter(Boolean).join(" ")}
  inert={$batchActionsActive ? true : undefined}
>
  {#if view}
    <Dropdown
      type="inline"
      size={DROPDOWN_SIZE[size]}
      hideLabel
      maxHeight="20rem"
      labelText={translateWithId("viewLabel", {})}
      {items}
      selectedId={view.id}
      on:select={({ detail }) => select(detail.selectedId)}
      let:item
    >
      <span class:bx--toolbar-views__item={true}>
        <span dir="auto" class:bx--toolbar-views__name={true}>{item.text}</span>
        {#if item.hasDraft}
          <span class:bx--toolbar-views__note={true}
            >{translateWithId("viewChanged", {})}</span
          >
        {/if}
      </span>
    </Dropdown>
  {/if}
  {#if copyResult}
    <Tag size="sm" type={copyResult === "viewLinkCopied" ? "green" : "red"}
      >{translateWithId(copyResult, {})}</Tag
    >
  {:else if changed}
    <Tag size="sm" type="gray">{translateWithId("viewChanged", {})}</Tag>
  {/if}
  {#if changed}
    <div class:bx--toolbar-views__buttons={true}>
      {#if !view.locked}
        <Button kind="ghost" size={buttonSize} on:click={save}
          >{translateWithId("saveView", {})}</Button
        >
      {/if}
      <Button kind="ghost" size={buttonSize} on:click={reset}
        >{translateWithId("resetView", {})}</Button
      >
    </div>
  {/if}
  <MenuButton
    bind:ref={actionsRef}
    iconOnly
    size={MENU_SIZE_BY_TOOLBAR_SIZE[size]}
    labelText={translateWithId("viewActions", {})}
    class="bx--toolbar-action"
  >
    {#if changed && !view.locked}
      <MenuItem labelText={translateWithId("saveView", {})} on:click={save} />
    {/if}
    <MenuItem
      labelText="{translateWithId('saveNewView', {})}…"
      on:click={() => ask("create")}
    />
    {#if changed}
      <MenuItem labelText={translateWithId("resetView", {})} on:click={reset} />
    {/if}
    {#if linkTo}
      <MenuItem
        labelText={translateWithId("copyViewLink", {})}
        on:click={copyLink}
      />
    {/if}
    {#if view && !view.locked}
      <MenuItem
        labelText="{translateWithId('renameView', {})}…"
        on:click={() => ask("rename")}
      />
      <MenuDivider />
      <MenuItem
        kind="danger"
        labelText="{translateWithId('deleteView', {})}…"
        on:click={() => ask("delete")}
      />
    {/if}
  </MenuButton>
</div>

<Portal>
  <Modal
    lazy
    hasForm
    size="xs"
    open={dialogOpen && dialog !== "delete"}
    modalHeading={translateWithId(
      dialog === "rename" ? "renameView" : "saveNewView",
      {},
    )}
    primaryButtonText={translateWithId("saveView", {})}
    secondaryButtonText={translateWithId("cancelViewDialog", {})}
    iconDescription={translateWithId("closeViewDialog", {})}
    returnFocusTo={actionsRef}
    on:click:button--secondary={closeDialog}
    on:close={closeDialog}
    on:submit={submitName}
  >
    <Stack gap={5}>
      <TextInput
        data-modal-primary-focus
        labelText={translateWithId("viewName", {})}
        helperText={dialog === "rename"
          ? ""
          : translateWithId("viewNameHelp", {})}
        maxlength={MAX_NAME_LENGTH}
        invalid={problem !== ""}
        invalidText={problem}
        bind:value={name}
        on:input={() => {
          problem = "";
        }}
      />
      {#if shareText && dialog !== "rename"}
        <Checkbox labelText={shareText} bind:checked={isShared} />
      {/if}
    </Stack>
  </Modal>
  <Modal
    lazy
    danger
    size="xs"
    open={dialogOpen && dialog === "delete"}
    modalHeading={translateWithId("deleteViewTitle", {
      name: dialogView?.name,
    })}
    primaryButtonText={translateWithId("deleteView", {})}
    secondaryButtonText={translateWithId("cancelViewDialog", {})}
    iconDescription={translateWithId("closeViewDialog", {})}
    returnFocusTo={actionsRef}
    on:click:button--secondary={closeDialog}
    on:close={closeDialog}
    on:submit={remove}
  >
    <p>
      {translateWithId(
        dialogView?.shared ? "deleteSharedViewBody" : "deleteViewBody",
        {},
      )}
    </p>
  </Modal>
</Portal>
