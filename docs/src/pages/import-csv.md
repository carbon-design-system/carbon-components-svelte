---
title: Import a CSV file
layout: guide
description: "A recipe for importing rows from a CSV file: match the columns, correct only the wrong values, and say how many rows go in and how many stay out."
keywords: ["spreadsheet", "Excel", "XLSX", "upload", "bulk import", "column mapping"]
---

## Try it

Import 12,000 suppliers with the example file. Twelve values are wrong, and one of them is a number that another supplier has.

<FileSource src="/framed/ImportCsv/ImportCsv" />

To see what a failed request does, turn off the network in your browser's developer tools before you press "Check" or "Import".

## The parts

| On the page | Made with |
| --- | --- |
| The steps | [Stepper](/components/Stepper). `validate` reads the file and checks the rows, and its buttons show the loading state while it runs |
| The file | [FileField](/components/FileField) with `accept` and `maxFileSize` |
| The columns | [DataTable](/components/DataTable) with `stacked`, and a [Select](/components/Select) for each field |
| The wrong values | [DataTable](/components/DataTable) with `stacked`, and a [TextInput](/components/TextInput) for each value |
| The progress | [ProgressBar](/components/ProgressBar) |
| The rows left out | `toCsv`, which also keeps a formula in a value from running, and `downloadFile` |

There is no `Import` component. The fields, the checks and the requests come from your app, so copy the example and edit it.

## The file and its columns

| Case | Rule |
| --- | --- |
| Excel files | The example reads CSV only, and says so at the file. For .xlsx, read the file with a library and add the type to `accept`. |
| Reading the file | `parseCsv` in the example is a short stand-in. Use a CSV library for files of any origin. |
| Columns with a known name | Choose them for the user, and show the first values, so that a wrong match is seen. |
| A required field without a column | The field is marked, and the step stays open. |
| A column that doesn't fit | When more than half of its values are wrong, and none of them has a probable value, the column is wrong. Say so at the field: "12,000 of 12,000 values don't fit". |
| Columns that no field takes | Name them, so that nobody looks for the values later. |
| Dates | A date such as 03/04 has two meanings. Ask once for the whole column. |

## The wrong values

| Case | Rule |
| --- | --- |
| What to show | Only the wrong values, each with its line in the file. |
| The same mistake in many rows | One button, which names both values: "Change 4 from Deutschland to DE". A second press takes it back. |
| A probable value | Offer it: "Use 30". Don't change a value without asking. |
| Numbers that are in use | Only your server knows them. Ask it in the check, and say who has the number. |
| The same number twice | Compare with the corrections too, and name the other line. |
| A long list | Show 50 a page with [Pagination](/components/Pagination). The heading and the buttons count all pages. |
| A corrected row | It stays where it is until the import, and so does a row that is left out. |
| Going back | The corrections stay, except in a field that takes another column now. |

## The import

| Case | Rule |
| --- | --- |
| The button | It counts what it does: "Import 11,988, leave out 12". Both numbers add up to the rows of the file. |
| While it runs | The page keeps its height, and the values can't be changed. |
| The request fails | All rows go in or none. Then the same button tries again, and nobody has to find out which rows are missing. |
| Afterwards | Say both counts, and offer the rows left out as a file, with the line and the reason of each. |

Check every row on the server again: between the check and the import, somebody can take a number.
