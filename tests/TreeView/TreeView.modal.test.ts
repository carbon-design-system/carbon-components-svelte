import { render, screen } from "@testing-library/svelte";
import { user } from "../utils/user";
import TreeViewModal from "./TreeView.modal.test.svelte";

describe.each([undefined, true])(
  "TreeView in a modal (virtualize: %s)",
  (virtualize) => {
    it("closes the modal on Escape", async () => {
      const onClose = vi.fn();
      render(TreeViewModal, { props: { virtualize, onClose } });
      screen.getByRole("treeitem", { name: "Finance" }).focus();

      await user.keyboard("{Escape}");
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("keeps Tab in the modal", async () => {
      render(TreeViewModal, { props: { virtualize } });
      screen.getByRole("treeitem", { name: "Finance" }).focus();

      await user.tab();
      expect(
        screen.getByRole("button", { name: "Close the modal" }),
      ).toHaveFocus();
    });
  },
);
