<script>
  /**
   * One comment of a thread or of an activity list.
   * @event {null} edit
   * @event {null} delete
   * @event {null} retry
   * @slot {{}} - The text.
   * @slot {{}} field - Instead of the text while `editing` is set.
   */

  /** @type {import("./CommentThread.svelte").CommentThreadComment} */
  export let comment;

  /** Set to `true` for a comment that the user can change */
  export let own = false;

  /** Set to `true` to show the slot `field` instead of the text */
  export let editing = false;

  /** Specify the time as it is shown */
  export let timeText = "";

  /** Specify the full date and time */
  export let timeTitle = "";

  /** @type {string | undefined} */
  export let dateTime = undefined;

  /** @type {(time: string) => string} */
  export let editedText = (time) => time;

  /** Specify the text that stands for a deleted comment */
  export let deletedText = "";

  export let actionsText = "";
  export let editText = "";
  export let deleteText = "";
  export let sendingText = "";
  export let failedText = "";
  export let retryText = "";

  import { createEventDispatcher } from "svelte";
  import OverflowMenu from "../OverflowMenu/OverflowMenu.svelte";
  import OverflowMenuItem from "../OverflowMenu/OverflowMenuItem.svelte";
  import UserAvatar from "../UserAvatar/UserAvatar.svelte";
  import BuiltinTrashCan from "../icons/TrashCan.svelte";
  import BuiltinWarningFilled from "../icons/WarningFilled.svelte";
  import { getIconContext } from "../utils/icon-context.js";

  const { TrashCan = BuiltinTrashCan, WarningFilled = BuiltinWarningFilled } =
    getIconContext();
  const dispatch = createEventDispatcher();

  $: isSending = comment.state === "sending";
  $: hasFailed = comment.state === "failed";
  $: hasActions = own && !isSending && !editing;
</script>

<li
  data-comment={comment.id}
  class:bx--comment={true}
  class:bx--comment--deleted={comment.deleted}
  class:bx--comment--sending={isSending}
>
  {#if comment.deleted}
    <span class:bx--comment__face={true}><TrashCan /></span>
    <div dir="auto" class:bx--comment__body={true}>{deletedText}</div>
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
        {:else if !hasFailed && timeText}
          <time
            dir="auto"
            datetime={dateTime}
            title={timeTitle}
            class:bx--comment__time={true}
            >{comment.editedAt == null ? timeText : editedText(timeText)}</time
          >
        {/if}
        {#if hasActions}
          <span class:bx--comment__actions={true}>
            <OverflowMenu size="sm" flipped iconDescription={actionsText}>
              <OverflowMenuItem
                text={editText}
                on:click={() => dispatch("edit")}
              />
              <OverflowMenuItem
                danger
                text={deleteText}
                on:click={() => dispatch("delete")}
              />
            </OverflowMenu>
          </span>
        {/if}
      </div>
      {#if editing}
        <slot name="field" />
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
              on:click={() => dispatch("retry")}>{retryText}</button
            >
          {/if}
        </div>
      {/if}
    </div>
  {/if}
</li>
