<script>
  import { Breadcrumb, BreadcrumbItem } from "carbon-components-svelte";

  /** @param {string[]} names */
  const list = (names) => names.map((name) => ({ id: name, text: name }));

  const folders = list(["reader", "writer"]);
  const files = list(["batch.go", "commit.go", "commit_test.go", "pool.go"]);

  let folder = "writer";
  let file = "pool.go";
</script>

<Breadcrumb
  size="sm"
  orientation="horizontal"
  noTrailingSlash
  labelText="Open file"
>
  <BreadcrumbItem
    menu={folders}
    selectedId={folder}
    on:select={(e) => {
      folder = e.detail.selectedId;
    }}
  >
    {folder}
  </BreadcrumbItem>
  <BreadcrumbItem
    menu={files}
    selectedId={file}
    isCurrentPage
    on:select={(e) => {
      file = e.detail.selectedId;
    }}
  >
    {file}
  </BreadcrumbItem>
</Breadcrumb>
