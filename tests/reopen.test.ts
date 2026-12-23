import { render, screen } from "@testing-library/svelte";
import Coachmark from "carbon-components-svelte/Coachmark/Coachmark.svelte";
import ComposedModal from "carbon-components-svelte/ComposedModal/ComposedModal.svelte";
import InterstitialScreen from "carbon-components-svelte/InterstitialScreen/InterstitialScreen.svelte";
import Modal from "carbon-components-svelte/Modal/Modal.svelte";
import Popconfirm from "carbon-components-svelte/Popconfirm/Popconfirm.svelte";
import Popover from "carbon-components-svelte/Popover/Popover.svelte";
import SidePanel from "carbon-components-svelte/SidePanel/SidePanel.svelte";
import Tearsheet from "carbon-components-svelte/Tearsheet/Tearsheet.svelte";
import ShellBanner from "carbon-components-svelte/UIShell/ShellBanner.svelte";
import ReopenTest from "./Reopen.test.svelte";
import { user } from "./utils/user";

const escape = () => user.keyboard("{Escape}");
const click = (name: string) => () =>
  user.click(screen.getByRole("button", { name }));

const cases: {
  name: string;
  component: unknown;
  props?: Record<string, unknown>;
  opened: string;
  close: () => Promise<void>;
}[] = [
  { name: "Modal", component: Modal, opened: ".is-visible", close: escape },
  {
    name: "ComposedModal",
    component: ComposedModal,
    opened: ".is-visible",
    close: escape,
  },
  {
    name: "SidePanel",
    component: SidePanel,
    opened: "[role=dialog]",
    close: escape,
  },
  {
    name: "Tearsheet",
    component: Tearsheet,
    props: { titleText: "Order" },
    opened: ".is-visible",
    close: escape,
  },
  {
    name: "InterstitialScreen",
    component: InterstitialScreen,
    opened: "[role=dialog]",
    close: escape,
  },
  {
    name: "Popconfirm, on cancel",
    component: Popconfirm,
    props: { title: "Delete?" },
    opened: ".bx--popconfirm--open",
    close: click("Cancel"),
  },
  {
    name: "Popconfirm, on confirm",
    component: Popconfirm,
    props: { title: "Delete?", confirmText: "Delete" },
    opened: ".bx--popconfirm--open",
    close: click("Delete"),
  },
  {
    name: "Popover, on click:outside",
    component: Popover,
    props: { closeOnOutsideClick: true },
    opened: ".bx--popover--open",
    close: () => user.click(document.body),
  },
  {
    name: "Coachmark",
    component: Coachmark,
    props: { titleText: "Order", closeIconDescription: "Dismiss" },
    opened: ".bx--coachmark--open",
    close: click("Dismiss"),
  },
  {
    name: "ShellBanner",
    component: ShellBanner,
    props: {
      title: "Order",
      dismissible: true,
      closeButtonDescription: "Dismiss",
    },
    // Closed under the pointer, the banner stays as an empty box.
    opened: ".bx--shell-banner:not(.bx--shell-banner--held)",
    close: click("Dismiss"),
  },
];

it.each(cases)(
  "$name opens again after its listener sets `open` to false",
  async ({ component, props, opened, close }) => {
    render(ReopenTest, { props: { component, props } });

    async function openAndClose() {
      // A click with the pointer would also be a click outside.
      screen.getByText("Show").click();
      await vi.waitFor(() =>
        expect(document.querySelector(opened)).not.toBeNull(),
      );
      // Outside-click listeners attach a task after opening.
      await new Promise((resolve) => setTimeout(resolve));
      await close();
      await vi.waitFor(() => expect(document.querySelector(opened)).toBeNull());
    }

    await openAndClose();
    await openAndClose();
  },
);
