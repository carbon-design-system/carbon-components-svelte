import { fireEvent, render, waitFor } from "@testing-library/svelte";
import FileUploaderButton from "carbon-components-svelte/FileUploader/FileUploaderButton.svelte";
import TagInput from "carbon-components-svelte/TagInput/TagInput.svelte";
import UserAvatarGroup from "carbon-components-svelte/UserAvatarGroup/UserAvatarGroup.svelte";
import { type ComponentType, tick } from "svelte";
import TagSet from "../TagSet/TagSet.test.svelte";
import { user } from "../utils/user";
import LocaleContext from "./LocaleContext.test.svelte";

const LATIN_DIGIT = /\d/;

function renderIn(
  locale: string,
  component: ComponentType,
  props: Record<string, unknown>,
) {
  return render(LocaleContext, {
    props: { component, settings: { locale }, props },
  }).container;
}

describe("counts in the locale context", () => {
  it("TagSet writes how many tags it leaves out", async () => {
    const labels = ["a", "b", "c", "d"];
    const container = renderIn("ar-EG", TagSet, { labels, maxVisible: 0 });
    await tick();
    expect(container).toHaveTextContent("+٤ more tags");
    expect(container.textContent).not.toMatch(LATIN_DIGIT);
  });

  it.each([
    [4, "+٤"],
    [1204, "٩٩+"],
  ])("UserAvatarGroup writes %i people it leaves out", (total, text) => {
    const container = renderIn("ar-EG", UserAvatarGroup, { total });
    expect(container).toHaveTextContent(text);
    expect(container.textContent).not.toMatch(LATIN_DIGIT);
  });

  it("TagInput announces how many tags it has", async () => {
    const container = renderIn("ar-EG", TagInput, { value: ["a", "b"] });
    await user.type(container.querySelector("input") as Element, "new{Enter}");
    await waitFor(() =>
      expect(document.body).toHaveTextContent("new added. ٣ tags."),
    );
  });

  it("FileUploaderButton writes how many files were picked", async () => {
    const container = renderIn("ar-EG", FileUploaderButton, { multiple: true });
    const files = ["a.txt", "b.txt"].map((name) => new File(["a"], name));
    await fireEvent.change(container.querySelector("input") as Element, {
      target: { files },
    });
    expect(container).toHaveTextContent("٢ files");
  });
});
