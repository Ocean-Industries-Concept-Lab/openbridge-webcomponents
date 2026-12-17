import {LitElement, html, nothing, unsafeCSS, type TemplateResult} from 'lit';
import {property} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import componentStyle from './alert-counter-item-experimental.css?inline';
import {customElement} from '../../decorator.js';
import '../badge/badge.js';
import {BadgeSize, BadgeType, BadgeVariant} from '../badge/badge.js';
import {AlertShape, renderAlertShape} from '../../alert-shapes.js';
import {AlertPaletteColor} from '../../types.js';

export {AlertPaletteColor};

/**
 * `ObcAlertCounterGlyph` – How a counter entry draws its count.
 *
 * - `badge`: a filled badge in the entry's colour, holding the count.
 * - `triangle`, `circle`, `square`, `hexagon`, `asterisk`: the shape in the
 *   entry's colour, with the count beside it.
 */
export enum ObcAlertCounterGlyph {
  Badge = 'badge',
  Triangle = 'triangle',
  Circle = 'circle',
  Square = 'square',
  Hexagon = 'hexagon',
  Asterisk = 'asterisk',
}

/**
 * One count of `obc-alert-counter-item-experimental`.
 *
 * `glyph` is a glyph name or any template, such as the frame of an alert
 * standard's glyph; a template draws in its own colours. `color` left out
 * draws the entry in the neutral colour. `label` names what is counted, for
 * the spoken summary: "Critical" is read as "2 Critical".
 */
export interface ObcAlertCounterEntry {
  count: number;
  label: string;
  glyph: ObcAlertCounterGlyph | TemplateResult;
  color?: AlertPaletteColor;
}

const badgeTypeOfEachColor: Record<AlertPaletteColor, BadgeType> = {
  [AlertPaletteColor.Alarm]: BadgeType.alarm,
  [AlertPaletteColor.Warning]: BadgeType.warning,
  [AlertPaletteColor.Caution]: BadgeType.caution,
  [AlertPaletteColor.Critical]: BadgeType.levelCritical,
  [AlertPaletteColor.Diagnostic]: BadgeType.levelDiagnostic,
};

const shapeOfEachGlyph: Record<
  Exclude<ObcAlertCounterGlyph, ObcAlertCounterGlyph.Badge>,
  AlertShape
> = {
  [ObcAlertCounterGlyph.Triangle]: AlertShape.Triangle,
  [ObcAlertCounterGlyph.Circle]: AlertShape.Circle,
  [ObcAlertCounterGlyph.Square]: AlertShape.Square,
  [ObcAlertCounterGlyph.Hexagon]: AlertShape.Hexagon,
  [ObcAlertCounterGlyph.Asterisk]: AlertShape.Asterisk,
};

/** The spoken summary of the entries, e.g. "2 Critical, 4 Alarm". */
export function alertCounterEntriesLabel(
  entries: readonly ObcAlertCounterEntry[]
): string {
  return entries.map((entry) => `${entry.count} ${entry.label}`).join(', ');
}

/**
 * `<obc-alert-counter-item-experimental>` – A row of alert counts, each drawn with the glyph and colour the application gives it.
 *
 * The counter of `obc-alert-counter-item` without `AlertType`: the application
 * lists the entries, in the order to show them, and picks each one's glyph and
 * palette colour from the alert standard it follows (#1473).
 *
 * ---
 *
 * ### Features
 * - **Filled badges:** the glyph `badge` draws the count in a badge filled
 *   with the entry's colour (Figma Global counter 1).
 * - **Shapes:** `triangle`, `circle`, `square`, `hexagon` and `asterisk` draw
 *   the shape in the entry's colour with the count beside it (Figma Global
 *   counter 2).
 * - **Any glyph:** a template in place of a glyph name is drawn beside the
 *   count as it is, such as a standard's unacknowledged alarm icon (Figma
 *   Global counter 3) or the timer icon of a shelved count.
 * - **Neutral:** an entry without `color` is drawn in the neutral colour.
 * - **Accessible summary:** the row is announced as one image labelled with
 *   the counts, e.g. "2 Critical, 4 Alarm".
 *
 * ---
 *
 * ### Usage Guidelines
 * - Entries are shown in the order given, a count of 0 included; leave an
 *   entry out to hide it.
 * - The counter is display-only: it renders no button and fires no events.
 *   `obc-alert-global-counter-experimental` puts it in front of the bell.
 * - A glyph and colour per criticality from the alert standard itself is
 *   open (#1483).
 *
 * ---
 *
 * ### Example
 *
 * ```html
 * <obc-alert-counter-item-experimental
 *   .entries=${[
 *     {count: 2, label: 'Alarm', glyph: 'badge', color: 'alarm'},
 *     {count: 4, label: 'Warning', glyph: 'circle', color: 'warning'},
 *     {count: 5, label: 'Shelved', glyph: html`<obi-timer-2></obi-timer-2>`},
 *   ]}
 * ></obc-alert-counter-item-experimental>
 * ```
 *
 * @property entries - The counts to show, in order: each a `count`, a `label` for the spoken summary, a `glyph` (`badge`, a shape name or a template) and an optional palette `color`.
 * @experimental
 */
@customElement('obc-alert-counter-item-experimental')
export class ObcAlertCounterItemExperimental extends LitElement {
  @property({type: Array, attribute: false})
  entries: ObcAlertCounterEntry[] = [];

  private renderFilledBadge(entry: ObcAlertCounterEntry) {
    const badgeType =
      entry.color === undefined
        ? BadgeType.regular
        : badgeTypeOfEachColor[entry.color];
    return html`<obc-badge
      class="filled-badge"
      size=${BadgeSize.large}
      type=${badgeType}
      .number=${entry.count}
    ></obc-badge>`;
  }

  private renderGlyphBeside(
    entry: ObcAlertCounterEntry,
    glyph: TemplateResult
  ) {
    return html`<obc-badge
      size=${BadgeSize.large}
      type=${BadgeType.regular}
      .variant=${BadgeVariant.flat}
      showIcon
      .number=${entry.count}
    >
      <span
        slot="badge-icon"
        class=${classMap({
          glyph: true,
          [`color-${entry.color ?? 'neutral'}`]: true,
        })}
        >${glyph}</span
      >
    </obc-badge>`;
  }

  private renderEntry(entry: ObcAlertCounterEntry) {
    if (entry.glyph === ObcAlertCounterGlyph.Badge) {
      return this.renderFilledBadge(entry);
    }
    if (typeof entry.glyph === 'string') {
      const shape = shapeOfEachGlyph[entry.glyph];
      return this.renderGlyphBeside(
        entry,
        html`<span class="shape shape-${shape}"
          >${renderAlertShape(shape, 'currentColor')}</span
        >`
      );
    }
    return this.renderGlyphBeside(entry, entry.glyph);
  }

  override render() {
    if (this.entries.length === 0) {
      return nothing;
    }
    return html`
      <div
        class="row"
        role="img"
        aria-label=${alertCounterEntriesLabel(this.entries)}
      >
        ${this.entries.map((entry) => this.renderEntry(entry))}
      </div>
    `;
  }

  static override styles = unsafeCSS(componentStyle);
}

declare global {
  interface HTMLElementTagNameMap {
    'obc-alert-counter-item-experimental': ObcAlertCounterItemExperimental;
  }
}
