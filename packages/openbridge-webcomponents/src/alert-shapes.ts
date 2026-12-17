/**
 * @module alert-shapes
 *
 * `alert-shapes` – The small alert shapes drawn in badges: the triangle, the
 * circle, the square, the hexagon and the asterisk, on a 12 × 12 view box.
 *
 * `obc-badge` draws them for its severity types, where each shape comes with
 * its severity colour; `obc-alert-counter-item-experimental` draws any of them
 * in any palette colour.
 */
import {html, nothing} from 'lit';

export enum AlertShape {
  Triangle = 'triangle',
  Circle = 'circle',
  Square = 'square',
  Hexagon = 'hexagon',
  Asterisk = 'asterisk',
}

const trianglePath =
  'M5.29694 1.72622L1.05702 9.32693C0.838739 9.71823 0.729598 9.91388 0.748108 10.0741C0.764257 10.2138 0.83853 10.3403 0.952704 10.4225C1.08357 10.5167 1.3076 10.5167 1.75567 10.5167H10.233C10.6809 10.5167 10.9049 10.5167 11.0357 10.4225C11.1499 10.3403 11.2242 10.2139 11.2404 10.0741C11.2589 9.914 11.1498 9.71837 10.9317 9.3271L6.69433 1.7264C6.46616 1.31712 6.35207 1.11247 6.20181 1.04447C6.07082 0.985194 5.92064 0.985175 5.78964 1.04442C5.63936 1.11238 5.52522 1.317 5.29694 1.72622Z';

const squarePath =
  'M2.2998 2H9.7002C9.848 2 9.92907 2.00015 9.9873 2.00488C9.98955 2.00507 9.99213 2.0047 9.99414 2.00488C9.99436 2.0072 9.9949 2.01006 9.99512 2.0127C9.99985 2.07093 10 2.152 10 2.2998V9.7002C10 9.848 9.99985 9.92907 9.99512 9.9873C9.99493 9.98958 9.99433 9.9921 9.99414 9.99414C9.9921 9.99433 9.98958 9.99493 9.9873 9.99512C9.92907 9.99985 9.848 10 9.7002 10H2.2998C2.152 10 2.07093 9.99985 2.0127 9.99512C2.01006 9.9949 2.0072 9.99436 2.00488 9.99414C2.0047 9.99213 2.00507 9.98955 2.00488 9.9873C2.00015 9.92907 2 9.848 2 9.7002V2.2998L2.00488 2.0127C2.0051 2.01009 2.00467 2.00718 2.00488 2.00488C2.00718 2.00467 2.01009 2.0051 2.0127 2.00488L2.2998 2Z';

const hexagonPath = 'M11 6L8.5 10.33H3.5L1 6L3.5 1.67H8.5L11 6Z';

const asteriskPath =
  'M5.25 1H6.75V5.7L9.955 3.85L10.705 5.15L7.5 7L10.705 8.85L9.955 10.15L6.75 8.3V11H5.25V8.3L2.045 10.15L1.295 8.85L4.5 7L1.295 5.15L2.045 3.85L5.25 5.7V1Z';

/**
 * The shape as an `<svg>` that fills its box. `stroke` is left off the
 * element when not given, so a stylesheet can still set it.
 */
export function renderAlertShape(
  shape: AlertShape,
  fill: string,
  stroke?: string
) {
  const strokeOrNothing = stroke ?? nothing;
  switch (shape) {
    case AlertShape.Circle:
      return html`
        <svg width="100%" height="100%" viewBox="0 0 12 12" fill="none">
          <circle
            cx="6"
            cy="6"
            r="4.5"
            fill=${fill}
            stroke=${strokeOrNothing}
          />
        </svg>
      `;
    case AlertShape.Square:
      return renderPath(squarePath, fill, strokeOrNothing);
    case AlertShape.Hexagon:
      return renderPath(hexagonPath, fill, strokeOrNothing);
    case AlertShape.Asterisk:
      return renderPath(asteriskPath, fill, strokeOrNothing);
    default:
      return renderPath(trianglePath, fill, strokeOrNothing);
  }
}

function renderPath(
  pathData: string,
  fill: string,
  stroke: string | typeof nothing
) {
  return html`
    <svg width="100%" height="100%" viewBox="0 0 12 12" fill="none">
      <path d=${pathData} fill=${fill} stroke=${stroke} />
    </svg>
  `;
}
