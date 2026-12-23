import { render, screen } from "@testing-library/svelte";
import ComposedModal from "carbon-components-svelte/ComposedModal/ComposedModal.svelte";
import InterstitialScreen from "carbon-components-svelte/InterstitialScreen/InterstitialScreen.svelte";
import Modal from "carbon-components-svelte/Modal/Modal.svelte";
import Popover from "carbon-components-svelte/Popover/Popover.svelte";
import SidePanel from "carbon-components-svelte/SidePanel/SidePanel.svelte";
import ReopenTest from "./Reopen.test.svelte";
import { user } from "./utils/user";

const escape = () => user.keyboard("{Escape}");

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
    name: "InterstitialScreen",
    component: InterstitialScreen,
    opened: "[role=dialog]",
    close: escape,
  },
  {
    name: "Popover, on click:outside",
    component: Popover,
    props: { closeOnOutsideClick: true },
    opened: ".bx--popover--open",
    close: () => user.click(document.body),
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
