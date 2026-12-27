import { createHoverFocusPause } from "../../src/utils/pause-on-hover-focus.js";

function fakeDismiss() {
  return { pause: vi.fn(), resume: vi.fn() };
}

function leaveEvent(
  type: "mouseleave" | "focusout",
  root: Element,
  relatedTarget: Element | null = document.body,
) {
  const event = new MouseEvent(type, { relatedTarget });
  Object.defineProperty(event, "currentTarget", { value: root });
  return event;
}

describe("createHoverFocusPause", () => {
  it("mouseleave/focusout resume when focus/pointer has left the root", () => {
    const dismiss = fakeDismiss();
    const { handleMouseleave, handleFocusOut } = createHoverFocusPause(
      dismiss,
      () => true,
    );

    const root = document.createElement("div");

    handleFocusOut(leaveEvent("focusout", root));
    expect(dismiss.resume).toHaveBeenCalledTimes(1);

    handleMouseleave(leaveEvent("mouseleave", root));
    expect(dismiss.resume).toHaveBeenCalledTimes(2);
  });

  it("does not resume when relatedTarget is still inside the root", () => {
    const dismiss = fakeDismiss();
    const { handleFocusOut } = createHoverFocusPause(dismiss, () => true);

    const root = document.createElement("div");
    const child = document.createElement("button");
    root.appendChild(child);

    handleFocusOut(leaveEvent("focusout", root, child));
    expect(dismiss.resume).not.toHaveBeenCalled();
  });

  it("resumes on mouseleave after pauseOnHover is turned off while paused", () => {
    const dismiss = fakeDismiss();
    let pauseOnHover = true;
    const { handleMouseenter, handleMouseleave } = createHoverFocusPause(
      dismiss,
      () => pauseOnHover,
    );
    const root = document.createElement("div");

    handleMouseenter();
    pauseOnHover = false;
    handleMouseleave(leaveEvent("mouseleave", root));

    expect(dismiss.resume).toHaveBeenCalledTimes(1);
  });

  it("does not resume when focus leaves while the pointer is still over the root", () => {
    const dismiss = fakeDismiss();
    const { handleMouseenter, handleFocusIn, handleFocusOut } =
      createHoverFocusPause(dismiss, () => true);
    const root = document.createElement("div");

    handleMouseenter();
    handleFocusIn();
    handleFocusOut(leaveEvent("focusout", root));

    expect(dismiss.resume).not.toHaveBeenCalled();
  });

  it("does not resume when the root still contains document.activeElement", () => {
    const dismiss = fakeDismiss();
    const { handleMouseleave } = createHoverFocusPause(dismiss, () => true);

    const root = document.createElement("div");
    const child = document.createElement("button");
    root.appendChild(child);
    document.body.appendChild(root);
    child.focus();

    handleMouseleave(leaveEvent("mouseleave", root, null));
    expect(dismiss.resume).not.toHaveBeenCalled();

    root.remove();
  });

  it("holds the pause from getPaused through hover and focus changes", () => {
    const dismiss = fakeDismiss();
    let paused = true;
    const { handleMouseenter, handleMouseleave, refresh } =
      createHoverFocusPause(
        dismiss,
        () => false,
        () => paused,
      );
    const root = document.createElement("div");

    handleMouseenter();
    handleMouseleave(leaveEvent("mouseleave", root));
    expect(dismiss.pause).toHaveBeenCalledTimes(2);
    expect(dismiss.resume).not.toHaveBeenCalled();

    paused = false;
    refresh();
    expect(dismiss.resume).toHaveBeenCalledTimes(1);
  });
});
