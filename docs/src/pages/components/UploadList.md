---
components: ["UploadList"]
description: An upload list shows many uploads at once, with the progress and the time left for all of them and the failed files first.
---

<script>
  import { UploadList } from "carbon-components-svelte";
</script>

## Uploading many files

Pass the tasks of `createUploadTasks`, which runs your upload function for each file, see the [upload queue](/components/FileUploader#upload-queue). The list keeps no files itself: each event asks for a change, and the example hands them to the queue.

- The title and the bar are for all files. The time left is an estimate from the last seconds, so it is rounded.
- Failed files come first, each with the message of its error. The button to try again is there only when that can help. Set `retry: false` on the error when it can't, such as for a file with a password.
- Then come the files on the way, up to `maxVisible`, with a count of the rest.
- Uploaded files are counted, and shown on request.

<FileSource src="/framed/UploadList/UploadListBasic" />

| Do | Why |
| --- | --- |
| Use when people add many files at once | One line says how far all of them are |
| Use a [FileField](/components/FileField) for a few files in a form | It shows the progress of each file in the field |
| Say in the error what to do next | "It has a password. Take it off, then add the file again." helps, "Error 422" doesn't |

A screen reader hears when a file fails and when all are done, not each step. After a file leaves the list, the focus moves to the next one, or to the title.

Without a network, the files wait and the list says so. They go on when the network is back.

## Docked

Set `dock` for a panel in the bottom corner of the window, for an upload that goes on while people use the page. It can be folded, and `bind:open` has its state. Once all files are done, a close button dispatches `close`: remove the tasks there.

Keep the queue in a module or a layout, so that it survives a change of page.

<FileSource src="/framed/UploadList/UploadListDock" />

## Icon

Use the `icon` slot to show the kind of each file. The slot has its `task`.

<FileSource src="/framed/UploadList/UploadListIcon" />
