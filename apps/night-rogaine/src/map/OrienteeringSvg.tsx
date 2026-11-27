import { useMemo } from 'react';
import { useThemeColors } from '@x10/shared/ui';

import { ROGAINE_CONFIG } from '../domain/config';
import type { RogaineSnapshot } from '../domain/rogaine';
import { distanceM } from '../domain/rules';
import type { MapLens, MapRole } from '../domain/today';
import { generateTerrain } from './terrain';
import { buildRogainePalette } from './theme';

export interface OrienteeringSvgProps {
  snapshot: RogaineSnapshot;
  lens: MapLens;
  role: MapRole;
  activeTeamId: string | null;
  focusControlId: string | null;
  label: string;
  onPickControl(controlId: string | null): void;
}

function starPoints(cx: number, cy: number, outerR: number, innerR: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`);
  }
  return pts.join(' ');
}

/**
 * Complete no-WebGL / SVG orienteering map fallback sharing the exact same terrain contours,
 * ponds, paths, magenta control circles, double rings, bonus stars, routes, and held hops.
 */
export function OrienteeringSvg({
  snapshot,
  lens,
  role,
  activeTeamId,
  focusControlId,
  label,
  onPickControl,
}: OrienteeringSvgProps) {
  const colors = useThemeColors();
  const palette = useMemo(() => buildRogainePalette(colors), [colors]);
  const terrain = useMemo(
    () => generateTerrain(snapshot.hunt.widthM, snapshot.hunt.heightM),
    [snapshot.hunt.widthM, snapshot.hunt.heightM],
  );

  const activeTeam = useMemo(
    () =>
      (activeTeamId ? snapshot.teamResults.find((t) => t.team.id === activeTeamId) : null) ??
      snapshot.teamResults[0] ??
      null,
    [snapshot.teamResults, activeTeamId],
  );

  const visitedSet = new Set(activeTeam?.acceptedControlIds ?? []);
  const routePunches = (activeTeam?.punches ?? []).filter((p) => p.status !== 'rejected' && p.control);
  const punchByCtrl = new Map(routePunches.map((p) => [p.control!.id, p]));

  return (
    <div
      className="flex h-full w-full items-center justify-center px-3 pt-20 pb-16 md:w-[calc(100%-var(--side-w,0px))] md:px-6"
      data-testid="rogaine-svg"
      data-renderer="svg"
    >
      <svg
        viewBox={`0 0 ${terrain.widthM} ${terrain.heightM}`}
        className="h-full max-h-[600px] w-full max-w-[920px] rounded-xl border border-line shadow-sm"
        role="img"
        aria-label={label}
      >
        {/* Clearing base */}
        <rect x={0} y={0} width={terrain.widthM} height={terrain.heightM} fill={palette.clearing} />

        {/* Woodland patches */}
        {terrain.woodlands.map((w, idx) => (
          <ellipse
            key={idx}
            cx={w.cx}
            cy={w.cy}
            rx={w.rx}
            ry={w.ry}
            transform={`rotate(${(w.rot * 180) / Math.PI} ${w.cx} ${w.cy})`}
            fill={palette.woodland}
          />
        ))}

        {/* Contours */}
        {terrain.contours.map((level) => (
          <path
            key={level.elevation}
            d={level.segments
              .map((s) => `M${s.x1.toFixed(1)},${s.y1.toFixed(1)}L${s.x2.toFixed(1)},${s.y2.toFixed(1)}`)
              .join('')}
            stroke={level.indexLine ? palette.contourIndex : palette.contour}
            strokeWidth={level.indexLine ? 1.8 : 1}
            fill="none"
          />
        ))}

        {/* Ponds */}
        {terrain.ponds.map((p, idx) => (
          <ellipse
            key={idx}
            cx={p.cx}
            cy={p.cy}
            rx={p.rx}
            ry={p.ry}
            transform={`rotate(${(p.rot * 180) / Math.PI} ${p.cx} ${p.cy})`}
            fill={palette.pondFill}
            stroke={palette.pondStroke}
            strokeWidth={1.6}
          />
        ))}

        {/* Footpaths */}
        {terrain.paths.map((path, idx) => (
          <polyline
            key={idx}
            points={path.map(([x, y]) => `${x},${y}`).join(' ')}
            fill="none"
            stroke={palette.path}
            strokeWidth={2}
            strokeDasharray="8 6"
          />
        ))}

        {/* Route heat */}
        {lens === 'heat' &&
          snapshot.teamResults.map((tr) => {
            const pts = tr.punches.filter((p) => p.status !== 'rejected' && p.control);
            if (pts.length < 2) return null;
            return (
              <polyline
                key={tr.team.id}
                points={pts.map((p) => `${p.control!.xM},${p.control!.yM}`).join(' ')}
                fill="none"
                stroke={palette.magentaSoft}
                strokeWidth={5}
              />
            );
          })}

        {/* Start/Finish HQ triangle */}
        <polygon
          points={`${ROGAINE_CONFIG.START_X_M},${ROGAINE_CONFIG.START_Y_M - 15} ${ROGAINE_CONFIG.START_X_M + 14},${ROGAINE_CONFIG.START_Y_M + 11} ${ROGAINE_CONFIG.START_X_M - 14},${ROGAINE_CONFIG.START_Y_M + 11}`}
          fill="none"
          stroke={palette.magenta}
          strokeWidth={3}
        />

        {/* Selected team route legs */}
        {routePunches.map((cur, idx) => {
          const fromX = idx === 0 ? ROGAINE_CONFIG.START_X_M : routePunches[idx - 1].control!.xM;
          const fromY = idx === 0 ? ROGAINE_CONFIG.START_Y_M : routePunches[idx - 1].control!.yM;
          return (
            <line
              key={cur.punch.id}
              x1={fromX}
              y1={fromY}
              x2={cur.control!.xM}
              y2={cur.control!.yM}
              stroke={cur.status === 'held' ? palette.heldDash : palette.magenta}
              strokeWidth={cur.status === 'held' ? 4 : 3.2}
              strokeDasharray={cur.status === 'held' ? '12 8' : undefined}
              data-testid={cur.status === 'held' ? 'svg-held-hop' : 'svg-route-leg'}
            />
          );
        })}

        {/* Controls */}
        {snapshot.controls.map((ctrl) => {
          const r = 13 + ctrl.points * 0.13;
          const visited = visitedSet.has(ctrl.id);
          const selected = focusControlId === ctrl.id;
          const punch = punchByCtrl.get(ctrl.id);
          const isHeld = snapshot.heldPunches.some((h) => h.status === 'held' && h.control?.id === ctrl.id);

          let opacity = 1;
          if (role === 'team' && activeTeam && !visited) {
            const d = distanceM(activeTeam.lastPosition.xM, activeTeam.lastPosition.yM, ctrl.xM, ctrl.yM);
            if (d > ROGAINE_CONFIG.FOG_RANGE_M) opacity = 0.28;
          }
          if (lens === 'flags' && !isHeld) opacity *= 0.32;

          const strokeCol = isHeld ? palette.heldDash : palette.magenta;

          return (
            <g
              key={ctrl.id}
              opacity={opacity}
              className="cursor-pointer"
              data-testid={`svg-control-${ctrl.code}`}
              role="button"
              tabIndex={0}
              aria-label={`Control ${ctrl.code} ${ctrl.label}, ${ctrl.points} points`}
              onClick={() => onPickControl(selected ? null : ctrl.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onPickControl(selected ? null : ctrl.id);
                }
              }}
            >
              {selected && <circle cx={ctrl.xM} cy={ctrl.yM} r={r + 10} fill={palette.magentaSoft} />}

              {ctrl.kind === 'bonus' ? (
                <polygon
                  points={starPoints(ctrl.xM, ctrl.yM, r + 3, r * 0.52)}
                  fill="none"
                  stroke={strokeCol}
                  strokeWidth={selected ? 4 : 3}
                />
              ) : (
                <>
                  <circle
                    cx={ctrl.xM}
                    cy={ctrl.yM}
                    r={r}
                    fill="none"
                    stroke={strokeCol}
                    strokeWidth={selected ? 4 : 3}
                  />
                  {ctrl.kind === 'mandatory' && (
                    <circle
                      cx={ctrl.xM}
                      cy={ctrl.yM}
                      r={r + 6}
                      fill="none"
                      stroke={strokeCol}
                      strokeWidth={2.5}
                    />
                  )}
                </>
              )}

              {visited && <circle cx={ctrl.xM} cy={ctrl.yM} r={4.5} fill={strokeCol} />}

              <text
                x={ctrl.xM + r + 9}
                y={ctrl.yM + 4}
                fill={palette.ink}
                fontSize={16}
                fontWeight={700}
                fontFamily="ui-monospace, monospace"
              >
                {ctrl.code}
                {lens === 'points' ? ` · ${ctrl.points}` : ''}
                {lens === 'time' && punch ? ` +${punch.minuteFromStart}m` : ''}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
