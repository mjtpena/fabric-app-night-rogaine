/**
 * All numeric thresholds and constants for Night Rogaine (Day 7.6).
 */
export const ROGAINE_CONFIG = {
  /** Minutes past durationMin before a team is disqualified from ranking (standard rogaine rule). */
  GRACE_MIN: 30,
  /** Maximum plausible sustained straight-line speed between two consecutive punches (m/s). */
  MAX_SPEED_MS: 3.2,
  /** Minimum separation between any two controls on the map (metres). */
  MIN_CONTROL_SPACING_M: 40,
  /** Default declared team pace (m/s, ~5.8 km/h brisk walk/jog). */
  DEFAULT_SPEED_MS: 1.6,
  /** Fog-of-war visibility radius (metres) around a team's latest punch in Player view. */
  FOG_RANGE_M: 320,
  /** Default campus map dimensions (metres). */
  DEFAULT_WIDTH_M: 1200,
  DEFAULT_HEIGHT_M: 900,
  /** Start/finish HQ coordinates on the campus ground (metres). */
  START_X_M: 600,
  START_Y_M: 450,
} as const;
