---
components: ["FileField"]
description: A file field takes one or more files in a form, with the label, helper text, sizes and states of the other fields.
---

<script>
  import { FileField } from "carbon-components-svelte";

  const certificate = [new File(["x".repeat(4000)], "certificate-2027.pem")];
</script>

## In a form

A file field has the height, the label and the messages of a [TextInput](/components/TextInput), so it lines up with the fields around it. The file takes the place of the empty field. Choose or drop another one to replace it. Set `name` to submit the file with the form.

With `required`, the form isn't sent without a file, and the field shows `requiredInvalidText`.

<FileSource src="/framed/FileField/FileFieldForm" />

| Do | Why |
| --- | --- |
| Use for a file that is one answer among others in a form | It looks and behaves like the fields around it |
| Use a [FileUploader](/components/FileUploader) on a page that is only about uploading | It has a larger area to drop files on |
| Say the types and the limit in `helperText` | People see them before they choose a file |

## Refused files

`accept`, `minFileSize`, `maxFileSize`, `maxFiles`, `preventDuplicate` and `validateFiles` decide which files are added. The field names each file that isn't, and says what works instead: "orders.pdf can't be added. Use PEM or CRT." The `rejected` event has the files and the reasons.

Set `rejectedText` for your own words or language. It gets the files with the same reason, the reason, the limits and the locale of `setLocaleContext`.

A browser and a person can both get around these checks. Check the file on the server too.

## Multiple files, with upload

Set `multiple` to list the files below the field. Set `upload` to send each file as soon as it is added, three at a time. The field shows the progress, and the error with a button to try again. `bind:uploads` has the state of each file, for a form that waits until all of them are sent.

`upload` works as in `createUploadTasks`, see the [upload queue](/components/FileUploader#upload-queue). An upload stops when its file is removed, and when the field leaves the page.

<FileSource src="/framed/FileField/FileFieldUpload" />

After a file is removed, the focus moves to the next one, or to the field when none is left.

## Invalid

<FileField
  labelText="Certificate"
  files={certificate}
  invalid
  invalidText="This certificate has expired."
/>

## Warning

<FileField
  labelText="Certificate"
  files={certificate}
  warn
  warnText="This certificate expires in 9 days."
/>

## Read-only

<FileField labelText="Certificate" files={certificate} readonly />

## Disabled

<FileField labelText="Certificate" disabled />

## Sizes

The field takes the size of its `Form`.

<FileField labelText="Extra small" size="xs" />

<FileField labelText="Small" size="sm" />

<FileField labelText="Large" size="xl" />
