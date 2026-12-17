import type {ReactiveController, ReactiveControllerHost} from 'lit';

/**
 * Focuses its host each time the host is added to the page, when the host's
 * `autofocus` property is set.
 *
 * The native attribute cannot reach a field inside a shadow root, and a page
 * honours it once at most. The controller waits for the host's update, so a
 * framework wrapper that sets `autofocus` just after inserting the element is
 * read too, then calls the host's `focus()` without scrolling the page.
 */
export class AutofocusController implements ReactiveController {
  constructor(private readonly host: ReactiveControllerHost & HTMLElement) {
    host.addController(this);
  }

  hostConnected() {
    void this.host.updateComplete.then(() => {
      if (this.host.autofocus && this.host.isConnected) {
        this.host.focus({preventScroll: true});
      }
    });
  }
}
