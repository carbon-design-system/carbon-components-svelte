<script>
  /**
   * @template {import("./CommentThread.svelte").CommentThreadComment} [Comment=import("./CommentThread.svelte").CommentThreadComment]
   */

  /**
   * One comment of a thread or of an activity list, and the field that
   * changes it.
   * @event {{ comment: Comment; text: string; mentions: import("../Mentions/Mentions.svelte").Mention[] }} edit
   * @event {{ comment: Comment }} delete
   * @event {{ comment: Comment }} retry
   * @slot {{}} - The text.
   */

  /** @type {Comment} */
  export let comment;

  /**
   * The `id` of the user as an author.
   * @type {string | number | undefined}
   */
  export let userId = undefined;

  /**
   * The `id` of the comment that is being changed.
   * @type {Comment["id"] | null | undefined}
   */
  export let editingId = null;

  /**
   * Changed texts that weren't saved when the user went on to another
   * comment. The comments of one list share it.
   * @type {Map<Comment["id"], { text: string; mentions: import("../Mentions/Mentions.svelte").Mention[] }>}
   */
  export let drafts;

  /** @type {ReadonlyArray<import("../Mentions/Mentions.svelte").MentionTrigger>} */
  export let triggers = [];

  /** @type {((draft: { text: string; mentions: ReadonlyArray<import("../Mentions/Mentions.svelte").Mention>; comment?: Comment }) => string) | undefined} */
  export let helperText = undefined;

  /** @type {import("./CommentThread.svelte").CommentThreadTimeContext} */
  export let context = {};

  /** @type {(time: number, context: import("./CommentThread.svelte").CommentThreadTimeContext) => string} */
  export let timeText = commentTime;

  /** @type {(time: string) => string} */
  export let editedText = (time) => time;

  /** @type {(comment: Comment) => string} */
  export let deletedText = () => "";

  export let actionsText = "";
  export let editText = "";
  export let deleteText = "";
  export let editLabelText = "";
  export let saveText = "";
  export let cancelText = "";
  export let sendingText = "";
  export let failedText = "";
  export let retryText = "";

  import { createEventDispatcher, onMount, tick } from "svelte";
  import CommentField from "../CommentField/CommentField.svelte";
  import OverflowMenu from "../OverflowMenu/OverflowMenu.svelte";
  import OverflowMenuItem from "../OverflowMenu/OverflowMenuItem.svelte";
  import UserAvatar from "../UserAvatar/UserAvatar.svelte";
  import BuiltinTrashCan from "../icons/TrashCan.svelte";
  import BuiltinWarningFilled from "../icons/WarningFilled.svelte";
  import { getIconContext } from "../utils/icon-context.js";
  import CommentTime from "./CommentTime.svelte";
  import { commentTime } from "./comment-time.js";

  const { TrashCan = BuiltinTrashCan, WarningFilled = BuiltinWarningFilled } =
    getIconContext();
  const dispatch = createEventDispatcher();

  /** @type {null | HTMLTextAreaElement} */
  let fieldRef = null;
  let value = "";
  /** @type {import("../Mentions/Mentions.svelte").Mention[]} */
  let mentions = [];
  let wasEditing = false;

  $: isSending = comment.state === "sending";
  $: hasFailed = comment.state === "failed";
  $: isOwn = userId !== undefined && comment.author.id === userId;
  $: editing = comment.id === editingId;
  $: hasActions = isOwn && !isSending && !editing;
  $: track(editing);

  /** @param {boolean} isEditing */
  function track(isEditing) {
    if (isEditing === wasEditing) return;
    wasEditing = isEditing;
    if (isEditing) {
      const draft = drafts.get(comment.id) ?? comment;
      drafts.delete(comment.id);
      value = draft.text;
      mentions = [...(draft.mentions ?? [])];
    } else if (value && value !== comment.text) {
      drafts.set(comment.id, { text: value, mentions });
    }
  }

  // A thread that is folded and shown again still has the text.
  onMount(() => () => {
    if (wasEditing && value && value !== comment.text)
      drafts.set(comment.id, { text: value, mentions });
  });

  async function edit() {
    editingId = comment.id;
    await tick();
    fieldRef?.focus();
    fieldRef?.setSelectionRange(fieldRef.value.length, fieldRef.value.length);
  }

  /** @param {CustomEvent<{ text: string; mentions: import("../Mentions/Mentions.svelte").Mention[] }>} event */
  function save(event) {
    const isChanged = event.detail.text !== comment.text || hasFailed;
    if (
      isSending ||
      (isChanged &&
        !dispatch("edit", { comment, ...event.detail }, { cancelable: true }))
    ) {
      event.preventDefault();
      return;
    }
    editingId = null;
  }
</script>

<li
  data-comment={comment.id}
  class:bx--comment={true}
  class:bx--comment--deleted={comment.deleted}
  class:bx--comment--sending={isSending}
>
  {#if comment.deleted}
    <span class:bx--comment__face={true}><TrashCan /></span>
    <div dir="auto" class:bx--comment__body={true}>{deletedText(comment)}</div>
  {:else}
    <span aria-hidden="true" class:bx--comment__face={true}>
      <UserAvatar
        size="sm"
        name={comment.author.name}
        image={comment.author.image}
        imageDescription=""
      />
    </span>
    <div class:bx--comment__body={true}>
      <div
        class:bx--comment__head={true}
        class:bx--comment__head--with-actions={hasActions}
      >
        <span dir="auto" class:bx--comment__author={true}
          >{comment.author.name}</span
        >
        {#if isSending}
          <span class:bx--comment__time={true}>{sendingText}</span>
        {:else if !hasFailed}
          <CommentTime
            date={comment.date}
            {context}
            {timeText}
            editedText={comment.editedAt == null ? undefined : editedText}
          />
        {/if}
        {#if hasActions}
          <span class:bx--comment__actions={true}>
            <OverflowMenu size="sm" flipped iconDescription={actionsText}>
              <OverflowMenuItem text={editText} on:click={edit} />
              <OverflowMenuItem
                danger
                text={deleteText}
                on:click={() => dispatch("delete", { comment })}
              />
            </OverflowMenu>
          </span>
        {/if}
      </div>
      {#if editing}
        <CommentField
          open
          bind:ref={fieldRef}
          bind:value
          bind:mentions
          labelText={editLabelText}
          helperText={helperText?.({ text: value, mentions, comment }) ?? ""}
          sendText={saveText}
          {cancelText}
          {triggers}
          readonly={isSending}
          on:cancel={() => (editingId = null)}
          on:submit={save}
        />
      {:else}
        <slot />
      {/if}
      {#if hasFailed}
        <div class:bx--comment__failed={true}>
          <WarningFilled />
          <span>{failedText}</span>
          {#if !editing}
            <button
              type="button"
              class:bx--comment__link={true}
              on:click={() => dispatch("retry", { comment })}
              >{retryText}</button
            >
          {/if}
        </div>
      {/if}
    </div>
  {/if}
</li>
