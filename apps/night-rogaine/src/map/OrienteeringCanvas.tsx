/** Default export so Canvas renderer can be lazy-loaded alongside the SVG fallback. */
import { useEffect, useMemo, useRef, type MouseEvent } from 'react';
import { useThemeColors } from '@x10/shared/ui';

import { ROGAINE_CONFIG } from '../domain/config';
import type { RogaineSnapshot } from '../domain/rogaine';
import { distanceM } from '../domain/rules';
import type { MapLens, MapRole } from '../domain/today';
import { generateTerrain } from './terrain';
import { buildRogainePalette } from './theme';

export interface OrienteeringCanvasProps {
  snapshot: RogaineSnapshot;
  lens: MapLens;
  role: MapRole;
  activeTeamId: string | null;
  focusControlId: string | null;
  reduced: boolean;
  label: string;
  onPickControl(controlId: string | null): void;
}

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, outerR: number, innerR: number) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export default function OrienteeringCanvas({
  snapshot,
  lens,
  role,
  activeTeamId,
  focusControlId,
  reduced,
  label,
  onPickControl,
}: OrienteeringCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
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

  // Store transform for accurate click hit-testing
  const transformRef = useRef({ scale: 1, ox: 0, oy: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let disposed = false;

    const render = (timeMs: number) => {
      if (disposed) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = Math.max(1, canvas.clientWidth);
      const cssH = Math.max(1, canvas.clientHeight);
      if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Fit 1200 x 900 map cleanly with safe margins for overlays
      const padX = 28;
      const padTop = 76;
      const padBottom = 64;
      const availW = Math.max(120, cssW - padX * 2);
      const availH = Math.max(120, cssH - padTop - padBottom);
      const scale = Math.min(availW / terrain.widthM, availH / terrain.heightM);
      const mapW = terrain.widthM * scale;
      const mapH = terrain.heightM * scale;
      const ox = (cssW - mapW) / 2;
      const oy = padTop + (availH - mapH) / 2;
      transformRef.current = { scale, ox, oy };

      const mx = (xM: number) => ox + xM * scale;
      const my = (yM: number) => oy + yM * scale;

      ctx.clearRect(0, 0, cssW, cssH);

      // Map sheet card with subtle border
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(ox, oy, mapW, mapH, 10);
      ctx.fillStyle = palette.clearing;
      ctx.fill();
      ctx.clip();

      // 1. Woodland tint patches
      ctx.fillStyle = palette.woodland;
      for (const w of terrain.woodlands) {
        ctx.save();
        ctx.translate(mx(w.cx), my(w.cy));
        ctx.rotate(w.rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, w.rx * scale, w.ry * scale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 2. Marching-squares contour lines
      for (const level of terrain.contours) {
        ctx.beginPath();
        ctx.strokeStyle = level.indexLine ? palette.contourIndex : palette.contour;
        ctx.lineWidth = level.indexLine ? 1.35 : 0.75;
        for (const s of level.segments) {
          ctx.moveTo(mx(s.x1), my(s.y1));
          ctx.lineTo(mx(s.x2), my(s.y2));
        }
        ctx.stroke();
      }

      // 3. Blue ponds
      for (const p of terrain.ponds) {
        ctx.save();
        ctx.translate(mx(p.cx), my(p.cy));
        ctx.rotate(p.rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.rx * scale, p.ry * scale, 0, 0, Math.PI * 2);
        ctx.fillStyle = palette.pondFill;
        ctx.fill();
        ctx.strokeStyle = palette.pondStroke;
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.restore();
      }

      // 4. Black/charcoal campus footpaths
      ctx.strokeStyle = palette.path;
      ctx.lineWidth = 1.25;
      ctx.setLineDash([5, 4]);
      for (const path of terrain.paths) {
        ctx.beginPath();
        path.forEach(([px, py], idx) => {
          if (idx === 0) ctx.moveTo(mx(px), my(py));
          else ctx.lineTo(mx(px), my(py));
        });
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // 5. Route heat lens: draw all teams' routes faintly
      if (lens === 'heat') {
        for (const tr of snapshot.teamResults) {
          const pts = tr.punches.filter((p) => p.status !== 'rejected' && p.control);
          if (pts.length < 2) continue;
          ctx.beginPath();
          ctx.strokeStyle = palette.magentaSoft;
          ctx.lineWidth = 3.2;
          pts.forEach((p, idx) => {
            const c = p.control!;
            if (idx === 0) ctx.moveTo(mx(c.xM), my(c.yM));
            else ctx.lineTo(mx(c.xM), my(c.yM));
          });
          ctx.stroke();
        }
      }

      // 6. Start / Finish HQ triangle (IOF standard)
      const hqX = mx(ROGAINE_CONFIG.START_X_M);
      const hqY = my(ROGAINE_CONFIG.START_Y_M);
      ctx.beginPath();
      ctx.moveTo(hqX, hqY - 10);
      ctx.lineTo(hqX + 9, hqY + 7);
      ctx.lineTo(hqX - 9, hqY + 7);
      ctx.closePath();
      ctx.strokeStyle = palette.magenta;
      ctx.lineWidth = 2;
      ctx.stroke();

      // 7. Selected team's route + head-torch cone + held dashed hop
      if (activeTeam) {
        const routePunches = activeTeam.punches.filter((p) => p.status !== 'rejected' && p.control);
        if (routePunches.length > 0) {
          // Pale head-torch cone radiating from latest punch, fading with sunset clock
          const last = routePunches[routePunches.length - 1].control!;
          const prev =
            routePunches.length >= 2
              ? routePunches[routePunches.length - 2].control!
              : { xM: ROGAINE_CONFIG.START_X_M, yM: ROGAINE_CONFIG.START_Y_M };
          const heading = Math.atan2(last.yM - prev.yM, last.xM - prev.xM);
          const duskFactor = Math.max(0.35, snapshot.timeLeftMin / snapshot.hunt.durationMin);
          const coneRadius = 155 * scale * (0.75 + 0.25 * duskFactor);
          const lx = mx(last.xM);
          const ly = my(last.yM);

          const grad = ctx.createRadialGradient(lx, ly, 4, lx, ly, coneRadius);
          grad.addColorStop(0, palette.torchCore);
          grad.addColorStop(1, palette.torchEdge);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(lx, ly);
          ctx.arc(lx, ly, coneRadius, heading - 0.52, heading + 0.52);
          ctx.closePath();
          ctx.fill();

          // Draw route legs
          const pulse = reduced ? 0 : (timeMs * 0.03) % 16;
          for (let i = 0; i < routePunches.length; i++) {
            const cur = routePunches[i];
            const fromX = i === 0 ? ROGAINE_CONFIG.START_X_M : routePunches[i - 1].control!.xM;
            const fromY = i === 0 ? ROGAINE_CONFIG.START_Y_M : routePunches[i - 1].control!.yM;
            const toX = cur.control!.xM;
            const toY = cur.control!.yM;

            ctx.beginPath();
            ctx.moveTo(mx(fromX), my(fromY));
            ctx.lineTo(mx(toX), my(toY));
            if (cur.status === 'held') {
              ctx.strokeStyle = palette.heldDash;
              ctx.lineWidth = 2.6;
              ctx.setLineDash([7, 5]);
              ctx.lineDashOffset = -pulse;
            } else {
              ctx.strokeStyle = palette.magenta;
              ctx.lineWidth = 2.2;
              ctx.setLineDash([]);
            }
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
      }

      // Also show all held hops in Flags lens
      if (lens === 'flags') {
        const pulse = reduced ? 0 : (timeMs * 0.035) % 16;
        for (const h of snapshot.heldPunches) {
          if (h.status !== 'held' || !h.control || !h.hopFromControl) continue;
          ctx.beginPath();
          ctx.moveTo(mx(h.hopFromControl.xM), my(h.hopFromControl.yM));
          ctx.lineTo(mx(h.control.xM), my(h.control.yM));
          ctx.strokeStyle = palette.heldDash;
          ctx.lineWidth = 3;
          ctx.setLineDash([8, 5]);
          ctx.lineDashOffset = -pulse;
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // 8. Controls (magenta circles scaled by points, double ring = mandatory, star = bonus)
      const visitedSet = new Set(activeTeam?.acceptedControlIds ?? []);
      const punchByCtrl = new Map(
        (activeTeam?.punches ?? [])
          .filter((p) => p.status !== 'rejected' && p.control)
          .map((p) => [p.control!.id, p]),
      );

      for (const ctrl of snapshot.controls) {
        const cx = mx(ctrl.xM);
        const cy = my(ctrl.yM);
        const r = (9 + ctrl.points * 0.09) * Math.max(0.75, Math.min(1.15, scale * 1.3));
        const visited = visitedSet.has(ctrl.id);
        const selected = focusControlId === ctrl.id;
        const punch = punchByCtrl.get(ctrl.id);
        const isHeld = snapshot.heldPunches.some((h) => h.status === 'held' && h.control?.id === ctrl.id);

        // Fog of war for Player role: dim unvisited controls beyond FOG_RANGE_M
        let alpha = 1;
        if (role === 'team' && activeTeam && !visited) {
          const dist = distanceM(activeTeam.lastPosition.xM, activeTeam.lastPosition.yM, ctrl.xM, ctrl.yM);
          if (dist > ROGAINE_CONFIG.FOG_RANGE_M) alpha = 0.28;
        }
        if (lens === 'flags' && !isHeld) alpha *= 0.32;

        ctx.save();
        ctx.globalAlpha = alpha;

        if (selected) {
          ctx.beginPath();
          ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
          ctx.fillStyle = palette.magentaSoft;
          ctx.fill();
        }

        const strokeCol = isHeld ? palette.heldDash : palette.magenta;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = selected ? 2.8 : 2;

        if (ctrl.kind === 'bonus') {
          drawStar(ctx, cx, cy, r + 2, r * 0.52);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
          if (ctrl.kind === 'mandatory') {
            ctx.beginPath();
            ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
            ctx.stroke();
          }
        }

        if (visited) {
          ctx.beginPath();
          ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
          ctx.fillStyle = strokeCol;
          ctx.fill();
        }

        // Label: code + lens annotation
        ctx.fillStyle = palette.ink;
        ctx.font = `600 11px ui-monospace, SFMono-Regular, monospace`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        let tag = ctrl.code;
        if (lens === 'points') tag = `${ctrl.code} · ${ctrl.points}`;
        else if (lens === 'visited') tag = `${ctrl.code} (${snapshot.controlVisitCounts.get(ctrl.id) ?? 0})`;
        else if (lens === 'time' && punch) tag = `${ctrl.code} +${punch.minuteFromStart}m`;
        else if (lens === 'flags' && isHeld) tag = `${ctrl.code} HELD`;

        ctx.fillText(tag, cx + r + 5, cy - 1);

        // Minute stamp on team's punches in default Points lens too
        if (lens === 'points' && punch) {
          ctx.fillStyle = palette.muted;
          ctx.font = `500 9.5px ui-monospace, SFMono-Regular, monospace`;
          ctx.fillText(`+${punch.minuteFromStart}m`, cx + r + 5, cy + 10);
        }

        ctx.restore();
      }

      // Scale bar & North arrow (bottom-right of map sheet)
      const barLen = 200 * scale;
      const bx = ox + mapW - barLen - 16;
      const by = oy + mapH - 16;
      ctx.strokeStyle = palette.ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(bx, by - 4);
      ctx.lineTo(bx, by);
      ctx.lineTo(bx + barLen, by);
      ctx.lineTo(bx + barLen, by - 4);
      ctx.stroke();
      ctx.fillStyle = palette.ink;
      ctx.font = '600 10px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('200 m', bx + barLen / 2, by - 6);

      ctx.restore();

      // Outer border of map sheet
      ctx.beginPath();
      ctx.roundRect(ox, oy, mapW, mapH, 10);
      ctx.strokeStyle = palette.line;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.restore();

      if (!reduced && !document.hidden) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);
    const onResize = () => {
      if (reduced) render(0);
    };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [snapshot, terrain, palette, lens, role, activeTeam, focusControlId, reduced]);

  const handleClick = (e: MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const { scale, ox, oy } = transformRef.current;

    let hitId: string | null = null;
    let bestDist = 24;
    for (const c of snapshot.controls) {
      const cx = ox + c.xM * scale;
      const cy = oy + c.yM * scale;
      const d = Math.hypot(px - cx, py - cy);
      if (d < bestDist) {
        bestDist = d;
        hitId = c.id;
      }
    }
    onPickControl(hitId === focusControlId ? null : hitId);
  };

  return (
    <div
      className="relative h-full w-full md:w-[calc(100%-var(--side-w,0px))]"
      data-testid="rogaine-canvas-host"
      data-renderer="canvas"
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={label}
        onClick={handleClick}
        className="h-full w-full cursor-crosshair"
      />
    </div>
  );
}
