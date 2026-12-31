import type { Readable, Writable } from "svelte/store";
import type {
  CommentThreadAuthor,
  CommentThreadComment,
  CommentThreadDone,
  CommentThreadMention,
} from "./CommentThread.svelte.js";

export interface CommentThreadState<
  Comment extends CommentThreadComment = CommentThreadComment,
> {
  comments: ReadonlyArray<Comment>;
  done: CommentThreadDone | null;
}

/** What is thrown, and for what. */
export interface CommentThreadFailure<
  Comment extends CommentThreadComment = CommentThreadComment,
> {
  action: "reply" | "edit" | "delete" | "done" | "reopen";
  error: unknown;
  /** Unset for `"done"` and `"reopen"`. */
  comment?: Comment;
}

/** What a request can return: the comment as the server has it, or a part. */
export type CommentThreadSaved<
  Comment extends CommentThreadComment = CommentThreadComment,
> = Partial<Comment> | null | undefined | void;

export interface CommentThreadOptions<
  Comment extends CommentThreadComment = CommentThreadComment,
> {
  /** Who writes. */
  user: CommentThreadAuthor;
  comments?: ReadonlyArray<Comment>;
  done?: CommentThreadDone | null;
  /**
   * Save a new comment. Return its `id` from the server, unless that keeps the
   * one it gets. Throw to mark it as failed. `reopens` is `true` when the
   * thread was done.
   */
  onReply?: (request: {
    comment: Comment;
    reopens: boolean;
  }) => CommentThreadSaved<Comment> | Promise<CommentThreadSaved<Comment>>;
  /** Save the new text of a comment. Throw to keep it in the open field. */
  onEdit?: (request: {
    comment: Comment;
    text: string;
    mentions: CommentThreadMention[];
  }) => CommentThreadSaved<Comment> | Promise<CommentThreadSaved<Comment>>;
  /** Delete a comment. Throw to bring it back. */
  onDelete?: (request: { comment: Comment }) => unknown;
  /** Save that the thread is done. Throw to open it again. */
  onDone?: (request: { done: CommentThreadDone }) => unknown;
  /** Save that the thread isn't done any more. Throw to take it back. */
  onReopen?: () => unknown;
  /** Called with what a request threw, such as to show a notification. */
  onError?: (failure: CommentThreadFailure<Comment>) => void;
}

/** An event of `CommentThread`, or an object with its `detail`. */
export interface CommentThreadEvent<Detail> {
  detail: Detail;
  preventDefault?: () => void;
}

/**
 * The methods have the names of the events of `CommentThread` and take them,
 * so `on:reply={thread.reply}` is all there is to write.
 */
export interface CommentThreadStore<
  Comment extends CommentThreadComment = CommentThreadComment,
> extends Readable<CommentThreadState<Comment>> {
  /** Bind it to `editingId`. It empties once a changed comment is saved. */
  editingId: Writable<Comment["id"] | null | undefined>;
  /** Show a comment at once, and save it. */
  reply(
    event: CommentThreadEvent<{
      text: string;
      mentions?: CommentThreadMention[];
    }>,
  ): void;
  /** Save a changed comment. The field stays open until it is. */
  edit(
    event: CommentThreadEvent<{
      comment: Comment;
      text: string;
      mentions: CommentThreadMention[];
    }>,
  ): void;
  /** Take a comment away at once, and delete it. */
  delete(event: CommentThreadEvent<{ comment: Comment }>): void;
  /** Send a comment that failed again. */
  retry(event: CommentThreadEvent<{ comment: Comment }>): void;
  done(): void;
  reopen(): void;
  /**
   * Take what the server has now, such as when somebody else wrote. Comments
   * that aren't sent stay.
   */
  update(state: Partial<CommentThreadState<Comment>>): void;
}

/**
 * The comments of a `CommentThread` as a store. What the user does shows at
 * once, and a text that couldn't be saved is never lost.
 */
export function createCommentThread<
  Comment extends CommentThreadComment = CommentThreadComment,
>(options: CommentThreadOptions<Comment>): CommentThreadStore<Comment>;
