import { render, screen } from "@testing-library/svelte";
import AILabel from "carbon-components-svelte/AILabel/AILabel.svelte";
import ActivityFeed from "carbon-components-svelte/ActivityFeed/ActivityFeed.svelte";
import AgentAvatar from "carbon-components-svelte/AgentAvatar/AgentAvatar.svelte";
import BigNumber from "carbon-components-svelte/BigNumber/BigNumber.svelte";
import Board from "carbon-components-svelte/Board/Board.svelte";
import ButtonComponent from "carbon-components-svelte/Button/Button.svelte";
import Carousel from "carbon-components-svelte/Carousel/Carousel.svelte";
import ChatLog from "carbon-components-svelte/Chat/ChatLog.svelte";
import Coachmark from "carbon-components-svelte/Coachmark/Coachmark.svelte";
import CoachmarkBeacon from "carbon-components-svelte/Coachmark/CoachmarkBeacon.svelte";
import CodeFind from "carbon-components-svelte/CodeFind/CodeFind.svelte";
import CodeSnippet from "carbon-components-svelte/CodeSnippet/CodeSnippet.svelte";
import ComboButton from "carbon-components-svelte/ComboButton/ComboButton.svelte";
import CommandPalette from "carbon-components-svelte/CommandPalette/CommandPalette.svelte";
import CommentThread from "carbon-components-svelte/CommentThread/CommentThread.svelte";
import ConditionBuilder from "carbon-components-svelte/ConditionBuilder/ConditionBuilder.svelte";
import ConfirmModal from "carbon-components-svelte/ConfirmModal/ConfirmModal.svelte";
import ContextMenuDivider from "carbon-components-svelte/ContextMenu/ContextMenuDivider.svelte";
import ContextMenuGroup from "carbon-components-svelte/ContextMenu/ContextMenuGroup.svelte";
import ContextMenuRadioGroup from "carbon-components-svelte/ContextMenu/ContextMenuRadioGroup.svelte";
import CopyButton from "carbon-components-svelte/CopyButton/CopyButton.svelte";
import CopyText from "carbon-components-svelte/CopyText/CopyText.svelte";
import Countdown from "carbon-components-svelte/Countdown/Countdown.svelte";
import DashboardGrid from "carbon-components-svelte/DashboardGrid/DashboardGrid.svelte";
import DecisionQueue from "carbon-components-svelte/DecisionQueue/DecisionQueue.svelte";
import Dialog from "carbon-components-svelte/Dialog/Dialog.svelte";
import DiffViewer from "carbon-components-svelte/DiffViewer/DiffViewer.svelte";
import Disclosure from "carbon-components-svelte/Disclosure/Disclosure.svelte";
import Divider from "carbon-components-svelte/Divider/Divider.svelte";
import EmptyState from "carbon-components-svelte/EmptyState/EmptyState.svelte";
import ErrorSummary from "carbon-components-svelte/ErrorSummary/ErrorSummary.svelte";
import Figure from "carbon-components-svelte/Figure/Figure.svelte";
import FileTree from "carbon-components-svelte/FileTree/FileTree.svelte";
import FileDownloadItem from "carbon-components-svelte/FileUploader/FileDownloadItem.svelte";
import AppliedFilters from "carbon-components-svelte/FilterPanel/AppliedFilters.svelte";
import FilterPanel from "carbon-components-svelte/FilterPanel/FilterPanel.svelte";
import FullPageError from "carbon-components-svelte/FullPageError/FullPageError.svelte";
import HoverCard from "carbon-components-svelte/HoverCard/HoverCard.svelte";
import ImageCompare from "carbon-components-svelte/ImageCompare/ImageCompare.svelte";
import ImageLoader from "carbon-components-svelte/ImageLoader/ImageLoader.svelte";
import ImageViewer from "carbon-components-svelte/ImageViewer/ImageViewer.svelte";
import InlineLoading from "carbon-components-svelte/InlineLoading/InlineLoading.svelte";
import Loading from "carbon-components-svelte/Loading/Loading.svelte";
import LogViewer from "carbon-components-svelte/LogViewer/LogViewer.svelte";
import MenuDivider from "carbon-components-svelte/Menu/MenuDivider.svelte";
import MenuItemGroup from "carbon-components-svelte/Menu/MenuItemGroup.svelte";
import MenuItemRadioGroup from "carbon-components-svelte/Menu/MenuItemRadioGroup.svelte";
import MenuButton from "carbon-components-svelte/MenuButton/MenuButton.svelte";
import MergeView from "carbon-components-svelte/MergeView/MergeView.svelte";
import Meter from "carbon-components-svelte/Meter/Meter.svelte";
import Modal from "carbon-components-svelte/Modal/Modal.svelte";
import MonthCalendar from "carbon-components-svelte/MonthCalendar/MonthCalendar.svelte";
import InlineNotification from "carbon-components-svelte/Notification/InlineNotification.svelte";
import NotificationButton from "carbon-components-svelte/Notification/NotificationButton.svelte";
import ToastNotification from "carbon-components-svelte/Notification/ToastNotification.svelte";
import { createMessages } from "carbon-components-svelte/Notification/messages.js";
import NotificationsPanel from "carbon-components-svelte/NotificationsPanel/NotificationsPanel.svelte";
import OverflowMenu from "carbon-components-svelte/OverflowMenu/OverflowMenu.svelte";
import PasswordRequirements from "carbon-components-svelte/PasswordRequirements/PasswordRequirements.svelte";
import Popconfirm from "carbon-components-svelte/Popconfirm/Popconfirm.svelte";
import Popover from "carbon-components-svelte/Popover/Popover.svelte";
import PresenceMark from "carbon-components-svelte/PresenceMark/PresenceMark.svelte";
import ProgressBar from "carbon-components-svelte/ProgressBar/ProgressBar.svelte";
import ProposedChange from "carbon-components-svelte/ProposedChange/ProposedChange.svelte";
import QRCode from "carbon-components-svelte/QRCode/QRCode.svelte";
import SaveBar from "carbon-components-svelte/SaveBar/SaveBar.svelte";
import SavingStatus from "carbon-components-svelte/SavingStatus/SavingStatus.svelte";
import Scheduler from "carbon-components-svelte/Scheduler/Scheduler.svelte";
import SearchMatches from "carbon-components-svelte/SearchMatches/SearchMatches.svelte";
import SelectionBar from "carbon-components-svelte/SelectionBar/SelectionBar.svelte";
import SessionTimeoutModal from "carbon-components-svelte/SessionTimeout/SessionTimeoutModal.svelte";
import SidePanel from "carbon-components-svelte/SidePanel/SidePanel.svelte";
import StepGrid from "carbon-components-svelte/StepGrid/StepGrid.svelte";
import StepLine from "carbon-components-svelte/StepLine/StepLine.svelte";
import Tearsheet from "carbon-components-svelte/Tearsheet/Tearsheet.svelte";
import TextAnnotations from "carbon-components-svelte/TextAnnotations/TextAnnotations.svelte";
import ExpandableTile from "carbon-components-svelte/Tile/ExpandableTile.svelte";
import SelectableTileGroup from "carbon-components-svelte/Tile/SelectableTileGroup.svelte";
import TileGrid from "carbon-components-svelte/TileGrid/TileGrid.svelte";
import TimeRangePicker from "carbon-components-svelte/TimeRangePicker/TimeRangePicker.svelte";
import TimeSlotPicker from "carbon-components-svelte/TimeSlotPicker/TimeSlotPicker.svelte";
import Timeline from "carbon-components-svelte/Timeline/Timeline.svelte";
import TimelineItem from "carbon-components-svelte/Timeline/TimelineItem.svelte";
import Toggletip from "carbon-components-svelte/Toggletip/Toggletip.svelte";
import TokenSearch from "carbon-components-svelte/TokenSearch/TokenSearch.svelte";
import Tooltip from "carbon-components-svelte/Tooltip/Tooltip.svelte";
import TooltipIcon from "carbon-components-svelte/TooltipIcon/TooltipIcon.svelte";
import TreeView from "carbon-components-svelte/TreeView/TreeView.svelte";
import TreeViewGrid from "carbon-components-svelte/TreeViewGrid/TreeViewGrid.svelte";
import Truncate from "carbon-components-svelte/Truncate/Truncate.svelte";
import UploadList from "carbon-components-svelte/UploadList/UploadList.svelte";
import UserAvatar from "carbon-components-svelte/UserAvatar/UserAvatar.svelte";
import VirtualList from "carbon-components-svelte/VirtualList/VirtualList.svelte";
import Add from "carbon-icons-svelte/lib/Add.svelte";
import { createIdleTimer } from "../../../src/SessionTimeout/idle-timer.js";
import { stubViewport } from "../../utils/match-media";
import type { AriaEntry } from "../contract";
import AccordionItem from "../fixtures/AccordionItem.test.svelte";
import BreadcrumbItemFixture from "../fixtures/BreadcrumbItem.test.svelte";
import Button from "../fixtures/Button.test.svelte";
import Card from "../fixtures/Card.test.svelte";
import CarouselItem from "../fixtures/CarouselItem.test.svelte";
import ChatButton from "../fixtures/ChatButton.test.svelte";
import ClickableTile from "../fixtures/ClickableTile.test.svelte";
import ComposedModal from "../fixtures/ComposedModal.test.svelte";
import ContextMenu from "../fixtures/ContextMenu.test.svelte";
import ContextMenuOption from "../fixtures/ContextMenuOption.test.svelte";
import FilterFlyout from "../fixtures/FilterFlyout.test.svelte";
import InterstitialScreen from "../fixtures/InterstitialScreen.test.svelte";
import InterstitialScreenBody from "../fixtures/InterstitialScreenBody.test.svelte";
import Link from "../fixtures/Link.test.svelte";
import LinkDownload from "../fixtures/LinkDownload.test.svelte";
import Menu from "../fixtures/Menu.test.svelte";
import MenuItem from "../fixtures/MenuItem.test.svelte";
import ModalBody from "../fixtures/ModalBody.test.svelte";
import NotificationActionButton from "../fixtures/NotificationActionButton.test.svelte";
import NotificationActionButtonInCallout from "../fixtures/NotificationActionButtonInCallout.test.svelte";
import NotificationQueue from "../fixtures/NotificationQueue.test.svelte";
import OutboundLink from "../fixtures/OutboundLink.test.svelte";
import OverflowMenuItem from "../fixtures/OverflowMenuItem.test.svelte";
import RadioTile from "../fixtures/RadioTile.test.svelte";
import SelectableTile from "../fixtures/SelectableTile.test.svelte";
import ShortcutHelp from "../fixtures/ShortcutHelp.test.svelte";
import TooltipDefinition from "../fixtures/TooltipDefinition.test.svelte";
import UnsavedChangesPromptFixture from "../fixtures/UnsavedChangesPrompt.test.svelte";

const nodes = [{ id: "docs", text: "Docs" }];

export const interactive: AriaEntry[] = [
  {
    name: "AILabel",
    render: (attrs) => render(AILabel, { props: attrs }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "AILabel",
    variant: "revert",
    render: (attrs) => render(AILabel, { props: { edited: true, ...attrs } }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "AccordionItem",
    render: (attrs) => render(AccordionItem, { props: attrs }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "Button",
    render: (attrs) => render(Button, { props: attrs }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "Button",
    variant: "href",
    render: (attrs) => render(Button, { props: { href: "/docs", ...attrs } }),
    target: () => screen.getByRole("link"),
  },
  {
    name: "Button",
    variant: "icon only",
    render: (attrs) =>
      render(ButtonComponent, {
        props: { icon: Add, iconDescription: "Add", ...attrs },
      }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "ChatButton",
    render: (attrs) => render(ChatButton, { props: attrs }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "ChatButton",
    variant: "quick action",
    render: (attrs) =>
      render(ChatButton, {
        props: { quickAction: true, selected: true, ...attrs },
      }),
    target: () => screen.getByRole("button", { pressed: true }),
  },
  {
    name: "Carousel",
    render: (attrs) => render(Carousel, { props: attrs }),
    target: () => screen.getByRole("region"),
  },
  {
    name: "Card",
    render: (attrs) => render(Card, { props: attrs }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "Card",
    variant: "href",
    render: (attrs) => render(Card, { props: { href: "/report", ...attrs } }),
    target: () => screen.getByRole("link"),
  },
  {
    name: "CarouselItem",
    render: (attrs) => render(CarouselItem, { props: attrs }),
    target: () => screen.getByRole("group"),
  },
  {
    name: "ClickableTile",
    render: (attrs) => render(ClickableTile, { props: attrs }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "ClickableTile",
    variant: "href",
    render: (attrs) =>
      render(ClickableTile, { props: { href: "/report", ...attrs } }),
    target: () => screen.getByRole("link"),
  },
  {
    name: "CodeSnippet",
    render: (attrs) =>
      render(CodeSnippet, { props: { code: "npm i", ...attrs } }),
    target: () => screen.getByRole("textbox"),
  },
  {
    name: "CodeSnippet",
    variant: "multi",
    render: (attrs) =>
      render(CodeSnippet, {
        props: { type: "multi", code: "npm i\nnpm t", ...attrs },
      }),
    target: () => screen.getByRole("textbox"),
  },
  {
    name: "CodeSnippet",
    variant: "inline",
    render: (attrs) =>
      render(CodeSnippet, {
        props: { type: "inline", code: "npm i", ...attrs },
      }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "ComposedModal",
    render: (attrs) => render(ComposedModal, { props: attrs }),
    target: () => screen.getByRole("alertdialog"),
    also: ["aria-roledescription"],
  },
  {
    name: "ContextMenu",
    render: (attrs) => render(ContextMenu, { props: attrs }),
    target: () => screen.getByRole("menu"),
  },
  {
    name: "ContextMenuOption",
    render: (attrs) => render(ContextMenuOption, { props: attrs }),
    target: () => screen.getByRole("menuitem"),
  },
  {
    name: "ContextMenuDivider",
    render: (attrs) => render(ContextMenuDivider, { props: attrs }),
    target: () => screen.getByRole("separator"),
  },
  {
    name: "ContextMenuGroup",
    render: (attrs) =>
      render(ContextMenuGroup, { props: { labelText: "Sort", ...attrs } }),
    target: () => screen.getByRole("group"),
  },
  {
    name: "ContextMenuRadioGroup",
    render: (attrs) =>
      render(ContextMenuRadioGroup, { props: { labelText: "Sort", ...attrs } }),
    target: () => screen.getByRole("group"),
  },
  {
    name: "CopyButton",
    render: (attrs) => render(CopyButton, { props: { text: "abc", ...attrs } }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "CopyText",
    render: (attrs) => render(CopyText, { props: { text: "abc", ...attrs } }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "Disclosure",
    render: (attrs) =>
      render(Disclosure, { props: { summary: "More", ...attrs } }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "Divider",
    render: (attrs) => render(Divider, { props: attrs }),
    target: () => screen.getByRole("separator"),
  },
  {
    name: "DiffViewer",
    render: (attrs) =>
      render(DiffViewer, { props: { "data-testid": "diff", ...attrs } }),
    target: () => screen.getByTestId("diff"),
  },
  {
    name: "MergeView",
    render: (attrs) =>
      render(MergeView, { props: { "data-testid": "merge", ...attrs } }),
    target: () => screen.getByTestId("merge"),
  },
  {
    name: "EmptyState",
    render: (attrs) =>
      render(EmptyState, { props: { "data-testid": "empty", ...attrs } }),
    target: () => screen.getByTestId("empty"),
  },
  {
    name: "PasswordRequirements",
    render: (attrs) => render(PasswordRequirements, { props: attrs }),
    target: () => screen.getByRole("list"),
  },
  {
    name: "ErrorSummary",
    render: (attrs) =>
      render(ErrorSummary, {
        props: {
          errors: [{ fieldId: "name", message: "Enter a name" }],
          ...attrs,
        },
      }),
    target: () => screen.getByRole("group"),
  },
  {
    name: "ErrorSummary",
    variant: "without focus",
    render: (attrs) =>
      render(ErrorSummary, {
        props: {
          errors: [{ fieldId: "name", message: "Enter a name" }],
          focusOnShow: false,
          ...attrs,
        },
      }),
    target: () => screen.getByRole("group"),
  },
  {
    name: "ExpandableTile",
    render: (attrs) => render(ExpandableTile, { props: attrs }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "ExpandableTile",
    variant: "interactive content",
    render: (attrs) =>
      render(ExpandableTile, {
        props: { hasInteractiveContent: true, ...attrs },
      }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "FullPageError",
    render: (attrs) =>
      render(FullPageError, {
        props: { labelText: "Error 404", title: "Not found", ...attrs },
      }),
    target: () => screen.getByRole("main"),
  },
  {
    name: "ImageLoader",
    // jsdom never loads images, so stub `Image` to settle as soon as the
    // component listens, rendering the loaded state.
    render: (attrs) => {
      vi.stubGlobal(
        "Image",
        class {
          src = "";
          onerror = null;
          set onload(callback: () => void) {
            callback();
          }
        },
      );
      try {
        return render(ImageLoader, {
          props: { src: "logo.png", alt: "Logo", ...attrs },
        });
      } finally {
        vi.unstubAllGlobals();
      }
    },
    target: () => screen.getByRole("img"),
  },
  {
    name: "InterstitialScreen",
    render: (attrs) => render(InterstitialScreen, { props: attrs }),
    target: () => screen.getByRole("dialog"),
  },
  {
    name: "InterstitialScreen",
    variant: "full screen",
    render: (attrs) =>
      render(InterstitialScreen, { props: { isFullScreen: true, ...attrs } }),
    target: () => screen.getByRole("main"),
  },
  {
    name: "CodeFind",
    render: (attrs) => render(CodeFind, { props: { open: true, ...attrs } }),
    target: () => screen.getByRole("search"),
  },
  {
    name: "CodeHint",
    exempt:
      "the list it names opens only after typing; tests/CodeHint covers the naming",
  },
  {
    name: "Mentions",
    exempt:
      "the menu it names opens only after typing; tests/Mentions covers the naming",
  },
  {
    name: "InterstitialScreenHeader",
    exempt:
      "header container; its close button is a fixed control named by iconDescription",
  },
  {
    name: "Link",
    render: (attrs) => render(Link, { props: { href: "/docs", ...attrs } }),
    target: () => screen.getByRole("link"),
  },
  {
    name: "Link",
    variant: "disabled",
    render: (attrs) => render(Link, { props: { disabled: true, ...attrs } }),
    target: () => screen.getByRole("link"),
  },
  {
    name: "Loading",
    render: (attrs) => render(Loading, { props: attrs }),
    target: () => screen.getByRole("dialog"),
  },
  {
    name: "Loading",
    variant: "transition",
    render: (attrs) =>
      render(Loading, { props: { transition: true, ...attrs } }),
    target: () => screen.getByRole("dialog"),
  },
  {
    name: "Menu",
    render: (attrs) => render(Menu, { props: attrs }),
    target: () => screen.getByRole("menu"),
  },
  {
    name: "MenuButton",
    render: (attrs) =>
      render(MenuButton, { props: { labelText: "Actions", ...attrs } }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "MenuButton",
    variant: "icon only",
    render: (attrs) =>
      render(MenuButton, {
        props: { labelText: "Actions", iconOnly: true, ...attrs },
      }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "MenuItem",
    render: (attrs) => render(MenuItem, { props: attrs }),
    target: () => screen.getByRole("menuitem"),
  },
  {
    name: "MenuDivider",
    render: (attrs) => render(MenuDivider, { props: attrs }),
    target: () => screen.getByRole("separator"),
  },
  {
    name: "MenuItemGroup",
    render: (attrs) =>
      render(MenuItemGroup, { props: { labelText: "Sort", ...attrs } }),
    target: () => screen.getByRole("group"),
  },
  {
    name: "MenuItemRadioGroup",
    render: (attrs) =>
      render(MenuItemRadioGroup, { props: { labelText: "Sort", ...attrs } }),
    target: () => screen.getByRole("group"),
  },
  {
    name: "Meter",
    render: (attrs) =>
      render(Meter, {
        props: {
          labelText: "Storage",
          helperText: "Resets monthly",
          value: 40,
          ...attrs,
        },
      }),
    target: () => screen.getByRole("meter"),
  },
  {
    name: "Modal",
    render: (attrs) =>
      render(Modal, {
        props: { open: true, alert: true, modalHeading: "Delete", ...attrs },
      }),
    target: () => screen.getByRole("alertdialog"),
    also: ["aria-roledescription"],
  },
  {
    name: "Modal",
    variant: "label and scrolling content",
    render: (attrs) =>
      render(Modal, {
        props: {
          open: true,
          modalLabel: "Account",
          modalHeading: "Terms",
          hasScrollingContent: true,
          ...attrs,
        },
      }),
    target: () => screen.getByRole("dialog"),
  },
  {
    name: "ModalBody",
    variant: "scrolling content",
    render: (attrs) => render(ModalBody, { props: attrs }),
    target: () => screen.getByRole("region"),
  },
  {
    name: "ModalHeader",
    exempt:
      "header container; its close button is a fixed control named by iconDescription",
  },
  {
    name: "ShortcutHelp",
    render: (attrs) => render(ShortcutHelp, { props: attrs }),
    target: () => screen.getByRole("dialog"),
  },
  {
    name: "NotificationButton",
    render: (attrs) => render(NotificationButton, { props: attrs }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "OverflowMenu",
    render: (attrs) => render(OverflowMenu, { props: attrs }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "OverflowMenu",
    variant: "open",
    render: (attrs) =>
      render(OverflowMenu, { props: { open: true, ...attrs } }),
    // An aria-label names the menu as well as its trigger.
    target: () => [screen.getByRole("button"), screen.getByRole("menu")],
    skip: {
      "aria-labelledby": "lands on the trigger only; the closed case covers it",
      "aria-describedby":
        "lands on the trigger only; the closed case covers it",
    },
  },
  {
    name: "OverflowMenuItem",
    render: (attrs) => render(OverflowMenuItem, { props: attrs }),
    target: () => screen.getByRole("menuitem"),
  },
  {
    name: "Popconfirm",
    render: (attrs) =>
      render(Popconfirm, {
        props: { open: true, title: "Delete this row?", ...attrs },
      }),
    target: () => screen.getByRole("alertdialog"),
  },
  {
    name: "Popconfirm",
    variant: "in a portal",
    render: (attrs) =>
      render(Popconfirm, {
        props: {
          open: true,
          portalPopover: true,
          title: "Delete this row?",
          ...attrs,
        },
      }),
    target: () => screen.getByRole("alertdialog"),
  },
  {
    // Popover has no role of its own; a consumer role and naming land on
    // the popover, in place or in a portal.
    name: "Popover",
    render: (attrs) =>
      render(Popover, { props: { open: true, role: "dialog", ...attrs } }),
    target: () => screen.getByRole("dialog"),
  },
  {
    name: "Popover",
    variant: "in a portal",
    render: (attrs) =>
      render(Popover, {
        props: { open: true, portalPopover: true, role: "dialog", ...attrs },
      }),
    target: () => screen.getByRole("dialog"),
  },
  {
    name: "Figure",
    render: (attrs) =>
      render(Figure, { props: { titleText: "Peak memory", ...attrs } }),
    target: () => screen.getByRole("figure"),
  },
  {
    name: "PresenceCursor",
    exempt: "always aria-hidden; the page lists who is here",
  },
  {
    name: "PresenceMark",
    render: (attrs) =>
      render(PresenceMark, {
        props: { name: "Farid Rahimi", "data-testid": "mark", ...attrs },
      }),
    target: () => screen.getByTestId("mark"),
  },
  {
    name: "ProposedChange",
    render: (attrs) =>
      render(ProposedChange, {
        props: { from: "15:30", "data-testid": "box", ...attrs },
      }),
    target: () => screen.getByTestId("box"),
  },
  {
    name: "ProgressBar",
    render: (attrs) =>
      render(ProgressBar, {
        props: {
          labelText: "Upload",
          helperText: "2 of 5 files",
          value: 40,
          ...attrs,
        },
      }),
    target: () => screen.getByRole("progressbar"),
  },
  {
    name: "RadioTile",
    render: (attrs) => render(RadioTile, { props: attrs }),
    target: () => screen.getByRole("radio"),
  },
  {
    name: "SelectableTile",
    render: (attrs) => render(SelectableTile, { props: attrs }),
    target: () => screen.getByRole("checkbox"),
  },
  {
    name: "SelectableTileGroup",
    render: (attrs) =>
      render(SelectableTileGroup, { props: { legendText: "Plans", ...attrs } }),
    target: () => screen.getByRole("group"),
  },
  {
    name: "AppliedFilters",
    render: (attrs) =>
      render(AppliedFilters, { props: { facets: [], filters: [], ...attrs } }),
    target: () => screen.getByRole("group"),
  },
  {
    name: "FilterPanel",
    render: (attrs) =>
      render(FilterPanel, {
        props: { facets: [], "data-testid": "panel", ...attrs },
      }),
    target: () => screen.getByTestId("panel"),
  },
  {
    name: "ConditionBuilder",
    render: (attrs) =>
      render(ConditionBuilder, {
        props: { "data-testid": "conditions", ...attrs },
      }),
    target: () => screen.getByTestId("conditions"),
  },
  {
    name: "TokenSearch",
    render: (attrs) =>
      render(TokenSearch, { props: { labelText: "Search", ...attrs } }),
    target: () => screen.getByRole("combobox"),
  },
  {
    name: "FilterFlyout",
    render: (attrs) => {
      stubViewport(1100);
      return render(FilterFlyout, { props: attrs });
    },
    target: () => screen.getByRole("complementary"),
  },
  {
    name: "SidePanel",
    render: (attrs) =>
      render(SidePanel, {
        props: {
          open: true,
          titleText: "Edit deployment",
          subtitleText: "Changes apply on the next deploy.",
          ...attrs,
        },
      }),
    target: () => screen.getByRole("dialog"),
  },
  {
    name: "TileGrid",
    render: (attrs) =>
      render(TileGrid, {
        props: {
          items: [{ id: "a", text: "Archive" }],
          labelText: "Icons",
          ...attrs,
        },
      }),
    target: () => screen.getByRole("group"),
  },
  {
    name: "Scheduler",
    render: (attrs) =>
      render(Scheduler, { props: { "data-testid": "plan", ...attrs } }),
    target: () => screen.getByTestId("plan"),
  },
  {
    name: "StepGrid",
    render: (attrs) =>
      render(StepGrid, {
        props: {
          labelText: "Shops",
          items: [{ id: "lurup", group: "done", shares: [1] }],
          steps: [{ id: "till", text: "Till" }],
          groups: [{ id: "done", text: "Done" }],
          ...attrs,
        },
      }),
    target: () => screen.getByRole("group"),
  },
  {
    name: "StepLine",
    render: (attrs) =>
      render(StepLine, {
        props: {
          labelText: "Sent, step 1 of 1",
          steps: [{ state: "current" }],
          ...attrs,
        },
      }),
    target: () => screen.getByRole("img"),
  },
  {
    name: "Tearsheet",
    render: (attrs) =>
      render(Tearsheet, {
        props: { open: true, titleText: "Create integration", ...attrs },
      }),
    target: () => screen.getByRole("dialog"),
  },
  {
    name: "Citation",
    exempt: "wrapper of a sentence; its numbers are named by labelText",
  },
  {
    name: "HoverCard",
    render: (attrs) => render(HoverCard, { props: { open: true, ...attrs } }),
    target: () => screen.getByRole("dialog"),
  },
  {
    name: "ActivityFeed",
    render: (attrs) => render(ActivityFeed, { props: attrs }),
    target: () => screen.getByRole("region"),
  },
  {
    name: "CommentThread",
    render: (attrs) => render(CommentThread, { props: attrs }),
    target: () => screen.getByRole("group"),
  },
  {
    name: "DecisionQueue",
    render: (attrs) => render(DecisionQueue, { props: attrs }),
    target: () => screen.getByRole("region"),
  },
  {
    name: "SearchMatches",
    render: (attrs) => render(SearchMatches, { props: { count: 3, ...attrs } }),
    target: () => screen.getByRole("group"),
  },
  {
    name: "SaveBar",
    render: (attrs) =>
      render(SaveBar, { props: { "data-testid": "bar", ...attrs } }),
    target: () => screen.getByTestId("bar"),
  },
  {
    name: "SelectionBar",
    render: (attrs) => render(SelectionBar, { props: { count: 2, ...attrs } }),
    target: () => screen.getByRole("region"),
  },
  {
    name: "Toggletip",
    render: (attrs) => render(Toggletip, { props: { open: true, ...attrs } }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "Tooltip",
    render: (attrs) => render(Tooltip, { props: { open: true, ...attrs } }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "Tooltip",
    variant: "trigger text",
    render: (attrs) =>
      render(Tooltip, {
        props: { open: true, hideIcon: true, triggerText: "Info", ...attrs },
      }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "TooltipDefinition",
    render: (attrs) => render(TooltipDefinition, { props: attrs }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "TooltipIcon",
    render: (attrs) =>
      render(TooltipIcon, {
        props: { tooltipText: "Help", icon: Add, ...attrs },
      }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "TooltipIcon",
    variant: "portal",
    render: (attrs) =>
      render(TooltipIcon, {
        props: {
          tooltipText: "Help",
          icon: Add,
          portalTooltip: true,
          ...attrs,
        },
      }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "TreeView",
    render: (attrs) =>
      render(TreeView, { props: { labelText: "Files", nodes, ...attrs } }),
    target: () => screen.getByRole("tree"),
  },
  {
    name: "TreeView",
    variant: "virtualized",
    render: (attrs) =>
      render(TreeView, {
        props: { labelText: "Files", nodes, virtualize: true, ...attrs },
      }),
    target: () => screen.getByRole("tree"),
  },
  {
    name: "FileTree",
    render: (attrs) =>
      render(FileTree, {
        props: { labelText: "Files", paths: ["go.mod"], ...attrs },
      }),
    target: () => screen.getByRole("tree"),
  },
  {
    name: "TreeViewGrid",
    render: (attrs) =>
      render(TreeViewGrid, {
        props: {
          labelText: "Files",
          headers: [{ key: "text", value: "Name" }],
          nodes,
          ...attrs,
        },
      }),
    target: () => screen.getByRole("treegrid"),
  },
  {
    name: "Breadcrumb",
    render: (attrs) => render(BreadcrumbItemFixture, { props: { nav: attrs } }),
    target: () => screen.getByRole("navigation"),
  },
  {
    name: "BreadcrumbItem",
    variant: "href",
    render: (attrs) => render(BreadcrumbItemFixture, { props: attrs }),
    target: () => screen.getByRole("link"),
  },
  {
    name: "BreadcrumbItem",
    variant: "no-href",
    // Without an href there is no link, so the item keeps the attributes.
    render: (attrs) =>
      render(BreadcrumbItemFixture, { props: { href: "", ...attrs } }),
    target: () => screen.getByRole("listitem"),
  },
  {
    // Naming lands on the dialog, not the wrapper.
    name: "Coachmark",
    render: (attrs) =>
      render(Coachmark, { props: { open: true, titleText: "Tip", ...attrs } }),
    target: () => screen.getByRole("dialog"),
  },
  {
    name: "CoachmarkBeacon",
    render: (attrs) =>
      render(CoachmarkBeacon, { props: { iconDescription: "Show", ...attrs } }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "ComboButton",
    render: (attrs) =>
      render(ComboButton, { props: { labelText: "Save", ...attrs } }),
    target: () => screen.getAllByRole("button")[0],
  },
  {
    name: "TimeRangePicker",
    render: (attrs) => render(TimeRangePicker, { props: attrs }),
    target: () => screen.getByRole("button", { expanded: false }),
  },
  {
    name: "Board",
    render: (attrs) => render(Board, { props: { id: "board", ...attrs } }),
    target: () => document.querySelector("#board") as HTMLElement,
  },
  {
    name: "DashboardGrid",
    render: (attrs) =>
      render(DashboardGrid, { props: { id: "dashboard", ...attrs } }),
    target: () => document.querySelector("#dashboard") as HTMLElement,
  },
  {
    name: "MonthCalendar",
    render: (attrs) =>
      render(MonthCalendar, { props: { id: "month", ...attrs } }),
    target: () => document.querySelector("#month") as HTMLElement,
  },
  {
    name: "TimeSlotPicker",
    render: (attrs) =>
      render(TimeSlotPicker, { props: { id: "slots", ...attrs } }),
    target: () => document.querySelector("#slots") as HTMLElement,
  },
  {
    name: "AgentAvatar",
    render: (attrs) =>
      render(AgentAvatar, { props: { name: "Tax", ...attrs } }),
    target: () => screen.getByRole("img"),
  },
  {
    name: "UserAvatar",
    variant: "tooltip",
    render: (attrs) =>
      render(UserAvatar, {
        props: { name: "Ada Lovelace", tooltipText: "Ada Lovelace", ...attrs },
      }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "BigNumber",
    render: (attrs) =>
      render(BigNumber, {
        props: { labelText: "Requests", value: 1200, ...attrs },
      }),
    target: () => screen.getByRole("figure"),
  },
  {
    name: "BigNumber",
    variant: "tooltip",
    render: (attrs) =>
      render(BigNumber, {
        props: {
          labelText: "Requests",
          value: 1200,
          tooltipDescription: "Last 24 hours",
          ...attrs,
        },
      }),
    target: () => screen.getByRole("figure"),
  },
  {
    name: "Dialog",
    render: (attrs) => render(Dialog, { props: { open: true, ...attrs } }),
    target: () => screen.getByRole("dialog"),
  },
  {
    name: "Dialog",
    variant: "modal",
    render: (attrs) =>
      render(Dialog, { props: { open: true, modal: true, ...attrs } }),
    target: () => screen.getByRole("dialog"),
  },
  {
    name: "ChatMessage",
    exempt:
      "message list item; its Retry button is named by retryText and its typing status by typingText",
  },
  {
    name: "ChatApproval",
    exempt: "container; its question is a group named by titleText",
  },
  {
    name: "ChatSteps",
    exempt: "container; its button is named by the line that it shows",
  },
  {
    name: "ChatTask",
    exempt: "a section named by labelText",
  },
  {
    name: "FileDownloadItem",
    render: (attrs) =>
      render(FileDownloadItem, {
        props: { href: "/files/report.pdf", name: "report.pdf", ...attrs },
      }),
    target: () => screen.getByRole("link"),
  },
  {
    name: "FileUploaderItem",
    exempt:
      "file row container; its Filename control is named by iconDescription",
  },
  {
    name: "Announcer",
    exempt:
      "two hidden live regions; a name on them would be read before every message",
  },
  {
    name: "FloatingPortal",
    exempt: "positioning wrapper; the slotted content carries its own role",
  },
  {
    name: "IconIndicator",
    exempt:
      "visible label with a decorative icon; no focusable or role element",
  },
  {
    name: "InlineLoading",
    render: (attrs) =>
      render(InlineLoading, { props: { description: "Saving", ...attrs } }),
    target: () => screen.getByRole("status"),
  },
  {
    name: "InlineLoading",
    variant: "transition",
    render: (attrs) =>
      render(InlineLoading, {
        props: { description: "Saving", transition: true, ...attrs },
      }),
    target: () => screen.getByRole("status"),
  },
  {
    name: "InlineLoading",
    variant: "error",
    render: (attrs) =>
      render(InlineLoading, {
        props: { status: "error", description: "Failed", ...attrs },
      }),
    target: () => screen.getByRole("alert"),
  },
  {
    name: "Callout",
    exempt:
      "static notice with no role or focusable element; its action is described by the title",
  },
  {
    name: "InlineNotification",
    render: (attrs) =>
      render(InlineNotification, {
        props: { title: "Error", subtitle: "Try again", ...attrs },
      }),
    target: () => screen.getByRole("status"),
  },
  {
    name: "InlineNotification",
    variant: "actionable",
    render: (attrs) =>
      render(InlineNotification, {
        props: {
          actionable: true,
          focusOnOpen: false,
          title: "Error",
          subtitle: "Try again",
          ...attrs,
        },
      }),
    target: () => screen.getByRole("alertdialog"),
  },
  {
    name: "InterstitialScreenBody",
    render: (attrs) => render(InterstitialScreenBody, { props: attrs }),
    target: () => screen.getByRole("region"),
  },
  {
    name: "InterstitialScreenFooter",
    exempt:
      "footer container; its buttons are fixed controls named by their text",
  },
  {
    name: "LinkDownload",
    render: (attrs) => render(LinkDownload, { props: attrs }),
    target: () => screen.getByRole("link"),
  },
  {
    name: "ListBoxMenuIcon",
    exempt:
      "chevron inside the list box field; its icon is named by translateWithId",
  },
  {
    name: "ModalFooter",
    exempt:
      "footer container; its buttons are fixed controls named by their text",
  },
  {
    name: "NotificationActionButton",
    render: (attrs) => render(NotificationActionButton, { props: attrs }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "NotificationActionButton",
    variant: "in a Callout",
    render: (attrs) =>
      render(NotificationActionButtonInCallout, { props: attrs }),
    target: () => screen.getByRole("button"),
  },
  {
    name: "OutboundLink",
    render: (attrs) => render(OutboundLink, { props: attrs }),
    target: () => screen.getByRole("link"),
  },
  {
    name: "ChangeCount",
    exempt: "text; no focusable or role element",
  },
  {
    name: "ShapeIndicator",
    exempt:
      "visible label with a decorative shape; no focusable or role element",
  },
  {
    name: "NotificationsPanel",
    render: (attrs) =>
      render(NotificationsPanel, {
        props: { messages: createMessages(), ...attrs },
      }),
    target: () => screen.getByRole("region"),
  },
  {
    name: "NotificationQueue",
    render: (attrs) => render(NotificationQueue, { props: attrs }),
    target: () => screen.getByRole("region"),
  },
  {
    name: "ToastNotification",
    render: (attrs) =>
      render(ToastNotification, {
        props: {
          title: "Saved",
          subtitle: "All changes saved",
          caption: "Just now",
          ...attrs,
        },
      }),
    target: () => screen.getByRole("status"),
  },
  {
    name: "ToastNotification",
    variant: "actionable",
    render: (attrs) =>
      render(ToastNotification, {
        props: {
          actionable: true,
          focusOnOpen: false,
          title: "Saved",
          subtitle: "All changes saved",
          caption: "Just now",
          ...attrs,
        },
      }),
    target: () => screen.getByRole("alertdialog"),
  },
  {
    name: "ConfirmModal",
    render: (attrs) =>
      render(ConfirmModal, {
        props: { open: true, title: "Delete this project?", ...attrs },
      }),
    target: () => screen.getByRole("alertdialog"),
  },
  {
    name: "SessionTimeoutModal",
    render: (attrs) =>
      render(SessionTimeoutModal, {
        props: {
          timer: createIdleTimer({ expiresAt: Date.now() + 60_000 }),
          ...attrs,
        },
      }),
    target: () => screen.getByRole("alertdialog"),
  },
  {
    name: "CommandPalette",
    render: (attrs) =>
      render(CommandPalette, { props: { open: true, ...attrs } }),
    target: () => screen.getByRole("dialog"),
  },
  {
    name: "QRCode",
    render: (attrs) =>
      render(QRCode, { props: { value: "https://example.com", ...attrs } }),
    target: () => screen.getByRole("img"),
  },
  {
    name: "UnsavedChangesPrompt",
    render: (attrs) => render(UnsavedChangesPromptFixture, { props: attrs }),
    target: () => screen.getByRole("alertdialog"),
  },
  {
    name: "Countdown",
    render: (attrs) => render(Countdown, { props: { seconds: 90, ...attrs } }),
    target: () => screen.getByRole("timer"),
  },
  {
    name: "UploadList",
    render: (attrs) =>
      render(UploadList, {
        props: {
          tasks: [
            {
              id: "a",
              file: new File(["a"], "a.txt"),
              status: "waiting",
              progress: undefined,
              error: undefined,
              canRetry: false,
            },
          ],
          ...attrs,
        },
      }),
    target: () => screen.getByRole("region"),
  },
  {
    name: "SavingStatus",
    render: (attrs) =>
      render(SavingStatus, { props: { status: "saved", ...attrs } }),
    target: () => document.querySelector(".bx--saving-status") as HTMLElement,
  },
  {
    // The group carries the consumer's name; the divider inside keeps its own.
    name: "ImageCompare",
    render: (attrs) =>
      render(ImageCompare, {
        props: { beforeSrc: "before.png", afterSrc: "after.png", ...attrs },
      }),
    target: () => screen.getByRole("group"),
  },
  {
    name: "ImageViewer",
    render: (attrs) =>
      render(ImageViewer, {
        props: { src: "check.png", "data-testid": "viewer", ...attrs },
      }),
    target: () => screen.getByTestId("viewer"),
  },
  {
    name: "ChatLog",
    render: (attrs) =>
      render(ChatLog, { props: { labelText: "Conversation", ...attrs } }),
    target: () => screen.getByRole("log"),
  },
  {
    name: "Markdown",
    exempt:
      "the root is a plain container of text; its code blocks and wide tables are named by the component (`codeLabel`, `tableLabel`)",
  },
  {
    // The text takes focus while clipped; the expand toggle has its own
    // visible label.
    name: "Truncate",
    render: (attrs) =>
      render(Truncate, { props: { reveal: "tooltip", ...attrs } }),
    target: (result) =>
      result.container.querySelector<HTMLElement>("p") as HTMLElement,
  },
  {
    // The wrapper holds the list and the show-earlier button; the list is
    // what a name describes.
    name: "Timeline",
    render: (attrs) =>
      render(Timeline, {
        props: { items: [{ id: "a", titleText: "Ordered" }], ...attrs },
      }),
    target: () => screen.getByRole("list"),
  },
  {
    name: "TimelineItem",
    render: (attrs) =>
      render(TimelineItem, { props: { titleText: "Ordered", ...attrs } }),
    target: () => screen.getByRole("listitem"),
  },
  {
    name: "TextAnnotations",
    render: (attrs) => render(TextAnnotations, { props: attrs }),
    target: () =>
      document.querySelector(".bx--text-annotations") as HTMLElement,
  },
  {
    name: "LogViewer",
    render: (attrs) => render(LogViewer, { props: attrs }),
    target: () => screen.getByRole("log"),
  },
  {
    name: "VirtualList",
    render: (attrs) =>
      render(VirtualList, { props: { labelText: "Events", ...attrs } }),
    target: () => screen.getByRole("region"),
  },
];
