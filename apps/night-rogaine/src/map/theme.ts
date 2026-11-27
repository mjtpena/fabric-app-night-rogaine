import type { ThemeColors } from '@x10/shared/ui';

export interface RogainePalette {
  dark: boolean;
  bgOuter: string;
  clearing: string;
  woodland: string;
  contour: string;
  contourIndex: string;
  path: string;
  pondFill: string;
  pondStroke: string;
  magenta: string;
  magentaSoft: string;
  torchCore: string;
  torchEdge: string;
  heldDash: string;
  ink: string;
  muted: string;
  surface: string;
  line: string;
  warn: string;
  bad: string;
  ok: string;
  info: string;
}

/**
 * Dusk IOF orienteering palette:
 * - Light: crisp dusk-daylight IOF sheet (pale clearing, muted sage-slate woodland, sepia contours, blue ponds, magenta controls).
 * - Dark: twilight night orienteering sheet with pale warm head-torch cone & luminous magenta controls.
 */
export function buildRogainePalette(colors: ThemeColors): RogainePalette {
  const dark = colors.dark;
  return {
    dark,
    bgOuter: dark ? '#080d16' : '#e4e8e4',
    clearing: dark ? '#111926' : '#f4f1e8',
    woodland: dark ? '#182730' : '#dce5da',
    contour: dark ? '#38465a' : '#c7b093',
    contourIndex: dark ? '#4d5f78' : '#a88c68',
    path: dark ? '#64748b' : '#475569',
    pondFill: dark ? '#173452' : '#bddcf0',
    pondStroke: dark ? '#3b82f6' : '#4f8db8',
    magenta: colors.accent[9] || (dark ? '#e879f9' : '#c026d3'),
    magentaSoft: dark ? 'rgba(232, 121, 249, 0.25)' : 'rgba(192, 38, 211, 0.16)',
    torchCore: dark ? 'rgba(254, 243, 199, 0.34)' : 'rgba(250, 204, 21, 0.22)',
    torchEdge: dark ? 'rgba(254, 243, 199, 0.0)' : 'rgba(250, 204, 21, 0.0)',
    heldDash: dark ? '#fb923c' : '#ea580c',
    ink: dark ? '#f1f5f9' : '#182230',
    muted: colors.muted || (dark ? '#94a3b8' : '#526071'),
    surface: colors.surface || (dark ? '#0f172a' : '#ffffff'),
    line: colors.line || (dark ? '#253247' : '#cbd5e1'),
    warn: colors.warn || (dark ? '#f59e0b' : '#d97706'),
    bad: colors.bad || (dark ? '#fb7185' : '#e11d48'),
    ok: colors.ok || (dark ? '#38bdf8' : '#0284c7'),
    info: colors.info || (dark ? '#a78bfa' : '#7c3aed'),
  };
}
