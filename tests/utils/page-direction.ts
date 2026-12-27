/** Set the page's text direction for the current test. */
export function setPageDirection(direction: "ltr" | "rtl") {
  document.documentElement.style.direction = direction;
  onTestFinished(() => {
    document.documentElement.style.removeProperty("direction");
  });
}
