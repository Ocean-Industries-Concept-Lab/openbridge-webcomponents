/**
 * Every running animation on the page, inside shadow roots too.
 * `document.getAnimations()` returns only the light DOM's, so a component's
 * own animations would keep running into the snapshot.
 */
export function allAnimations(
  root: Document | ShadowRoot = document
): Animation[] {
  const animations = root.getAnimations();
  for (const element of root.querySelectorAll('*')) {
    if (element.shadowRoot) {
      animations.push(...allAnimations(element.shadowRoot));
    }
  }
  return animations;
}
