export enum Direction {
  Up = 'up',
  Down = 'down',
  Left = 'left',
  Right = 'right',
}

export enum AlertType {
  Alarm = 'alarm',
  Warning = 'warning',
  Caution = 'caution',
  LevelCritical = 'level-critical',
  LevelHigh = 'level-high',
  LevelMedium = 'level-medium',
  LevelLow = 'level-low',
  LevelDiagnostic = 'level-diagnostic',
}

/**
 * `AlertPaletteColor` – One of the palette's alert colours, named by its
 * tokens (`--alert-<colour>-color`). It says nothing about a standard: the
 * application picks the colour its standard gives the alerts it shows.
 */
export enum AlertPaletteColor {
  Alarm = 'alarm',
  Warning = 'warning',
  Caution = 'caution',
  Critical = 'critical',
  Diagnostic = 'diagnostic',
}

/**
 * Flash tempo of an alert element. `default` resolves per alert type and
 * phase (see `resolveFlashingSpeed` in `alert-severity.ts`); `fixed` never
 * flashes.
 */
export enum FlashingSpeed {
  Default = 'default',
  Fast = 'fast',
  Slow = 'slow',
  VerySlow = 'very-slow',
  Fixed = 'fixed',
}

export type ResolvedFlashingSpeed = Exclude<
  FlashingSpeed,
  FlashingSpeed.Default
>;

export type FlashTempo = Exclude<ResolvedFlashingSpeed, FlashingSpeed.Fixed>;

export const ALERT_SEVERITY_PRIORITY = [
  AlertType.LevelCritical,
  AlertType.Alarm,
  AlertType.LevelHigh,
  AlertType.Warning,
  AlertType.LevelMedium,
  AlertType.Caution,
  AlertType.LevelLow,
  AlertType.LevelDiagnostic,
];

/**
 * Number of active alerts per severity: the level severities and the IEC
 * severities `alarm`, `warning` and `caution`. `rankAlertCounts` in
 * `alert-severity.ts` orders them and leaves out counts of zero or less.
 */
export interface AlertCounts {
  countLevelCritical?: number;
  countAlarm?: number;
  countLevelHigh?: number;
  countWarning?: number;
  countLevelMedium?: number;
  countCaution?: number;
  countLevelLow?: number;
  countLevelDiagnostic?: number;
}

/**
 * Alert counts drawn as a row's trailing badges: one badge per non-zero
 * count, most severe first, as `rankAlertCounts` orders them.
 */
export interface AlertBadgeCounts extends AlertCounts {
  /** Collapse all counts into one badge: total count, highest-severity style. */
  combine?: boolean;
}

export enum AlertCategory {
  a = 'a',
  b = 'b',
  c = 'c',
}

export interface Alert {
  id: string;
  tagId: string;
  source: string;
  text: string;
  note?: string;
  acknowledged:
    | false
    | {
        acknowledgedBy: string;
        acknowledgedAt: Date;
      };
  active:
    | true
    | {
        rectifiedTime: Date;
      };
  type: AlertType;
  time: Date;
  lastModified?: Date;
  shelved?:
    | false
    | {
        shelvedStartTime: Date;
        shelvedEndTime?: Date;
        shelvedBy?: string;
      };
  blocked?:
    | false
    | {
        blockedStartTime: Date;
        blockedEndTime?: Date;
        blockedBy?: string;
      };
  noAck?: boolean;
  noSilence?: boolean;
  category?: AlertCategory;
  memberOf?: string[];
}

export function isActive(alert: Alert) {
  return alert.active === true;
}

export function isAcknowledged(alert: Alert) {
  return alert.acknowledged !== false && alert.acknowledged !== undefined;
}

export function isShelved(alert: Alert) {
  return alert.shelved !== false && alert.shelved !== undefined;
}

export function isBlocked(alert: Alert) {
  return alert.blocked !== false && alert.blocked !== undefined;
}

export function comparePriorityAlerts(a: Alert, b: Alert) {
  if (a.type !== b.type) {
    return (
      ALERT_SEVERITY_PRIORITY.indexOf(b.type) -
      ALERT_SEVERITY_PRIORITY.indexOf(a.type)
    );
  }

  if (isActive(a) !== isActive(b)) {
    return isActive(a) ? 1 : -1;
  }

  if (isAcknowledged(a) !== isAcknowledged(b)) {
    return isAcknowledged(a) ? -1 : 1;
  }
  return a.time.getTime() - b.time.getTime();
}

export type TimeSinceFn = (time: Date) => string;

export function formatTimeSince(time: Date) {
  const now = new Date();
  const diff = now.getTime() - time.getTime();
  const diffInSeconds = diff / 1000;
  if (diffInSeconds < 60) {
    return Math.round(diffInSeconds) + 's';
  }
  const diffInMinutes = diffInSeconds / 60;
  if (diffInMinutes < 60) {
    return (
      Math.round(diffInMinutes) + 'm ' + Math.round(diffInSeconds % 60) + 's'
    );
  }
  const diffInHours = diffInMinutes / 60;
  if (diffInHours < 24) {
    return (
      Math.round(diffInHours) + 'h ' + Math.round(diffInMinutes % 60) + 'm'
    );
  }
  const diffInDays = diffInHours / 24;
  if (diffInDays < 365) {
    return Math.round(diffInDays) + 'd ' + Math.round(diffInHours % 24) + 'h';
  }
  return (
    Math.round(diffInDays / 365) + 'y ' + Math.round(diffInDays % 365) + 'd'
  );
}
