/**
 * @module alert-button-experimental-parts
 *
 * `alert-button-experimental-parts` – What `obc-alert-button-experimental` and
 * `obc-alert-global-counter-experimental` both draw beside their bell: the
 * silence button, and the window width their breakpoints compare with. Their
 * shared styles are `alert-button-experimental.css`.
 */
import {html, type ReactiveController, type ReactiveControllerHost} from 'lit';
import {msg} from '@lit/localize';
import '../../icons/icon-silence-iec.js';

export type ObcAlertButtonClickAlertEvent = CustomEvent<void>;
export type ObcAlertButtonClickSilenceEvent = CustomEvent<void>;

export function renderSilenceButton(options: {
  disabled: boolean;
  onClick: () => void;
}) {
  return html`
    <button
      class="silence-button"
      aria-label=${msg('Silence')}
      @click=${(event: MouseEvent) => {
        event.stopPropagation();
        options.onClick();
      }}
      ?disabled=${options.disabled}
    >
      <div class="visible-wrapper">
        <obi-silence-iec class="icon"></obi-silence-iec>
      </div>
    </button>
  `;
}

/** Re-renders the host when the window is resized, and reads the width again on connect. */
export class WindowWidthController implements ReactiveController {
  windowWidth = window.innerWidth;

  constructor(private readonly host: ReactiveControllerHost) {
    host.addController(this);
  }

  private readonly updateWindowWidth = () => {
    this.windowWidth = window.innerWidth;
    this.host.requestUpdate();
  };

  hostConnected(): void {
    this.updateWindowWidth();
    window.addEventListener('resize', this.updateWindowWidth);
  }

  hostDisconnected(): void {
    window.removeEventListener('resize', this.updateWindowWidth);
  }
}
