import { cleanup, render, screen, waitFor } from "@testing-library/svelte";
import ActivityFeed from "carbon-components-svelte/ActivityFeed/ActivityFeed.svelte";
import ChatSteps from "carbon-components-svelte/Chat/ChatSteps.svelte";
import ChatVersions from "carbon-components-svelte/Chat/ChatVersions.svelte";
import DiffViewer from "carbon-components-svelte/DiffViewer/DiffViewer.svelte";
import FileField from "carbon-components-svelte/FileField/FileField.svelte";
import FileDownloadItem from "carbon-components-svelte/FileUploader/FileDownloadItem.svelte";
import FileUploader from "carbon-components-svelte/FileUploader/FileUploader.svelte";
import FileUploaderItem from "carbon-components-svelte/FileUploader/FileUploaderItem.svelte";
import FileUploaderRejections from "carbon-components-svelte/FileUploader/FileUploaderRejections.svelte";
import { createForm } from "carbon-components-svelte/Form/create-form.js";
import ImageCompare from "carbon-components-svelte/ImageCompare/ImageCompare.svelte";
import LogViewer from "carbon-components-svelte/LogViewer/LogViewer.svelte";
import MergeView from "carbon-components-svelte/MergeView/MergeView.svelte";
import PromptInput from "carbon-components-svelte/PromptInput/PromptInput.svelte";
import SearchMatches from "carbon-components-svelte/SearchMatches/SearchMatches.svelte";
import HeaderNavItem from "carbon-components-svelte/UIShell/HeaderNavItem.svelte";
import ShellBanner from "carbon-components-svelte/UIShell/ShellBanner.svelte";
import UploadList from "carbon-components-svelte/UploadList/UploadList.svelte";
import { type ComponentType, tick } from "svelte";
import { writable } from "svelte/store";
import type { UploadOptions } from "../../src/FileUploader/upload-tasks.js";
import Board from "../Board/Board.test.svelte";
import CodeFind from "../CodeFind/CodeFind.test.svelte";
import CodeHint from "../CodeHint/CodeHint.test.svelte";
import CommandPalette from "../CommandPalette/CommandPalette.test.svelte";
import DataTablePrint from "../DataTable/DataTablePrint.test.svelte";
import FileUploaderDropArea from "../FileUploader/FileUploaderDropArea.test.svelte";
import { createDragEvent } from "../FileUploader/helpers";
import Mentions from "../Mentions/Mentions.test.svelte";
import SaveBar from "../SaveBar/SaveBar.test.svelte";
import HeaderSwitcher from "../UIShell/HeaderSwitcherItems.test.svelte";
import SideNavFilter from "../UIShell/SideNavFilter.test.svelte";
import { user } from "../utils/user";
import LocaleContext from "./LocaleContext.test.svelte";

type Props = Record<string, unknown>;

const LATIN_DIGIT = /\d/;
const LINES = Array.from({ length: 40 }, () => "same");
const file = (name: string) => new File(["a"], name);
const SIZED = new File(["x".repeat(1540)], "a.pdf");
const conflict = (own: string) => [...LINES, own].join("\n");

/** With the digits of Egypt, a number without the locale shows. */
async function renderInArabic(component: ComponentType, props: Props) {
  const { container } = render(LocaleContext, {
    props: { component, settings: { locale: "ar-EG" }, props },
  });
  await tick();
  return container;
}

const SHOWN: [string, ComponentType, Props, string[]][] = [
  [
    "ActivityFeed",
    ActivityFeed,
    { items: [], earlier: 12 },
    ["Show ١٢ earlier"],
  ],
  [
    "Board",
    Board,
    {
      columns: [{ id: "a", title: "Open", limit: 3 }],
      items: [{ id: "x", column: "a", title: "Card" }],
    },
    ["١ of ٣"],
  ],
  [
    "ChatSteps",
    ChatSteps,
    {
      steps: [
        { id: "a", text: "Read", duration: 61_000 },
        { id: "b", text: "Write", duration: 1000, status: "error" },
      ],
    },
    ["٢ steps in ١ min ٢ s, ١ failed"],
  ],
  ["ChatVersions", ChatVersions, { count: 3, page: 2 }, ["٢ of ٣"]],
  [
    "FileUploaderRejections",
    FileUploaderRejections,
    {
      added: 2,
      rejected: ["a", "b", "c", "d"].map((name) => ({
        file: file(name),
        reason: "duplicate",
      })),
    },
    ["٤ of ٦ files not added", "Show all ٤"],
  ],
  [
    "HeaderNavItem",
    HeaderNavItem,
    { text: "Orders", href: "#", count: 1204 },
    ["١٬٢٠٤"],
  ],
  [
    "PromptInput",
    PromptInput,
    {
      value: "abc",
      maxCount: 2000,
      attachments: [{ id: "a", name: "plan.pdf", size: 1_540_000 }],
    },
    ["٣/٢٬٠٠٠", "١٫٥ MB"],
  ],
  ["SearchMatches", SearchMatches, { count: 12, position: 3 }, ["٣ of ١٢"]],
  [
    "ShellBanner",
    ShellBanner,
    {
      items: ["a", "b", "c"].map((title) => ({ title, dismissId: title })),
    },
    ["٢ more"],
  ],
  [
    "UploadList",
    UploadList,
    {
      tasks: ["a", "b", "c"].map((name, i) => ({
        id: name,
        file: file(name),
        status: i === 0 ? "complete" : "error",
        error: "Too slow",
        canRetry: true,
      })),
    },
    ["١ of ٣ files uploaded", "٢ files need", "Try ٢ files again"],
  ],
];

describe("counts in the locale context", () => {
  it.each(SHOWN)("%s shows them", async (_, component, props, texts) => {
    const container = await renderInArabic(component, props);
    for (const text of texts) expect(container).toHaveTextContent(text);
    expect(container.textContent).not.toMatch(LATIN_DIGIT);
  });

  it("LogViewer counts equal items", async () => {
    await renderInArabic(LogViewer, {
      collapseRepeats: true,
      items: ["a", "b", "c"].map((id) => ({ id, text: "Retry" })),
    });
    const button = screen.getByRole("button", { name: "٣ times" });
    expect(button).toHaveAttribute("data-count", "×٣");
  });

  it("CommandPalette counts all items of a group", async () => {
    await renderInArabic(CommandPalette, {
      groups: [
        {
          key: "pages",
          label: "Invoices",
          limit: 2,
          items: Array.from({ length: 12 }, (_, i) => ({
            id: `${i}`,
            text: "Rent",
          })),
        },
      ],
    });
    await user.type(screen.getByRole("combobox"), "rent");
    await waitFor(() =>
      expect(document.body).toHaveTextContent("All ١٢ invoices"),
    );
  });

  it("SaveBar counts the changes", async () => {
    await renderInArabic(SaveBar as unknown as ComponentType, {
      form: createForm({ initialValues: { name: "", city: "" } }),
    });
    await user.type(screen.getByLabelText("Name"), "a");
    expect(document.body).toHaveTextContent("١ change not saved");
  });

  it("FileField and UploadList write sizes", async () => {
    const big = new File(["x".repeat(1540)], "a.pdf");
    const container = await renderInArabic(FileField, {
      labelText: "Contract",
      maxFileSize: 1200,
    });
    const input = container.querySelector("input[type=file]");
    await user.upload(input as HTMLInputElement, big);
    expect(container).toHaveTextContent(
      "a.pdf is ١٫٥ kB. The limit is ١٫٢ kB.",
    );
    cleanup();

    await renderInArabic(UploadList, {
      tasks: [{ id: "a", file: big, status: "uploading", progress: 0.5 }],
    });
    expect(document.body).toHaveTextContent("٧٧٠ B of ١٫٥ kB");
  });

  it("FileField, PromptInput and ImageCompare write percents", async () => {
    const container = await renderInArabic(FileField, {
      upload: (_: File, { progress }: UploadOptions) => {
        progress(0.45);
        return new Promise(() => {});
      },
    });
    const input = container.querySelector("input[type=file]");
    await user.upload(input as HTMLInputElement, SIZED);
    expect(container).toHaveTextContent("٤٥٪");
    cleanup();

    await renderInArabic(PromptInput, {
      attachments: [
        { id: "a", name: "plan.pdf", status: "uploading", progress: 45 },
      ],
    });
    expect(
      screen.getByRole("progressbar", { name: /^Uploading ٤٥٪/ }),
    ).toBeInTheDocument();
    cleanup();

    await renderInArabic(ImageCompare, { value: 45 });
    expect(screen.getByRole("slider")).toHaveAttribute(
      "aria-valuetext",
      expect.stringMatching(/^Showing ٤٥٪.* of Before$/),
    );
  });

  it.each([
    ["FileUploader", FileUploader, { files: [SIZED], fileSize: true }],
    ["FileUploaderItem", FileUploaderItem, { name: "a.pdf", fileSize: 1540 }],
    ["FileDownloadItem", FileDownloadItem, { name: "a.pdf", fileSize: 1540 }],
  ] as [string, ComponentType, Props][])(
    "%s writes a size, and follows the locale",
    async (_, component, props) => {
      const settings = writable({ locale: "ar-EG" });
      const { container } = render(LocaleContext, {
        props: { component, settings, props },
      });
      await tick();
      expect(container).toHaveTextContent("١٫٥ kB");
      settings.set({ locale: "de" });
      await tick();
      expect(container).toHaveTextContent("1,5 kB");
    },
  );

  it("FileUploader writes binary units in the locale", async () => {
    const container = await renderInArabic(FileUploader, {
      files: [SIZED],
      fileSize: "binary",
    });
    expect(container).toHaveTextContent("١٫٥ KiB");
  });

  it("DiffViewer and MergeView count lines and conflicts", async () => {
    await renderInArabic(DiffViewer, {
      oldText: conflict("a"),
      newText: conflict("b"),
    });
    expect(document.body).toHaveTextContent("٣٧ unchanged lines");
    cleanup();

    await renderInArabic(MergeView, {
      base: conflict("a"),
      current: { text: conflict("b") },
      incoming: { text: conflict("c") },
    });
    expect(document.body).toHaveTextContent("٣٧ unchanged lines");
    expect(document.body).toHaveTextContent("Conflict ١ of ١");
    expect(document.body).toHaveTextContent("١ of ١ open");
  });

  it.each([
    [
      "CodeHint",
      CodeHint,
      { items: [{ text: "query" }, { text: "end" }] },
      ".",
      "٢ suggestions",
    ],
    ["Mentions", Mentions, {}, "@ali", "٢ suggestions available"],
    ["SideNavFilter", SideNavFilter, {}, "back", "١ page"],
  ])("%s announces them", async (_, component, props, text, said) => {
    const container = await renderInArabic(component, props);
    const field = container.querySelector("textarea, input");
    await user.click(field as Element);
    await user.keyboard(text);
    await waitFor(() => expect(document.body).toHaveTextContent(said));
  });

  it("CodeFind counts the matches, and those it replaced", async () => {
    const container = await renderInArabic(CodeFind, {
      value: "let a;\nlet b;",
      open: true,
      searchText: "let",
      replaceText: "var",
    });
    const status = container.querySelector("[role=search] [role=status]");
    await waitFor(() => expect(status).toHaveTextContent("of ٢"));
    await user.click(screen.getByRole("button", { name: "Replace all" }));
    expect(status).toHaveTextContent("٢ replaced");
  });

  it("FileUploaderDropContainer counts the files over it", async () => {
    await renderInArabic(FileUploaderDropArea, {});
    const pdf = { kind: "file", type: "application/pdf" };
    const png = { kind: "file", type: "image/png" };
    for (const type of ["dragenter", "dragover"]) {
      const event = createDragEvent(type as "drop", []);
      Object.defineProperties(event.dataTransfer as DataTransfer, {
        types: { value: ["Files"] },
        items: { value: [pdf, pdf, png] },
      });
      screen.getByRole("button", { name: "Row" }).dispatchEvent(event);
    }
    await tick();
    expect(document.body).toHaveTextContent("Add ٣ files to Contracts");
    expect(document.body).toHaveTextContent("١ of them can't be added");
  });

  it("DataTable counts the parts of a wide table on paper", async () => {
    const headers = Array.from({ length: 12 }, (_, i) => ({
      key: `key${i}`,
      value: "Column",
    }));
    await renderInArabic(DataTablePrint, {
      props: { print: true, headers, rows: [{ id: "a" }] },
    });
    window.dispatchEvent(new Event("beforeprint"));
    expect(document.body).toHaveTextContent("Part ١ of ٣");
    window.dispatchEvent(new Event("afterprint"));
  });

  it("HeaderSwitcher counts all items", async () => {
    const container = await renderInArabic(HeaderSwitcher, {
      recentIds: ["a"],
      switcher: {
        items: Array.from({ length: 12 }, (_, i) => ({
          id: String.fromCharCode(97 + i),
          text: `Account ${String.fromCharCode(97 + i)}`,
        })),
        search: true,
      },
    });
    await user.click(container.querySelector("button") as Element);
    await waitFor(() => expect(document.body).toHaveTextContent("All ١٢"));
  });
});
