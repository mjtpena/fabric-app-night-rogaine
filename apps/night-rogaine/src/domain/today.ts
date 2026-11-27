import type { TodayItem } from '@x10/shared/ui';

import type { RogaineSnapshot } from './rogaine';
import { distanceM } from './rules';

export type MapLens = 'points' | 'visited' | 'time' | 'heat' | 'flags';
export type MapRole = 'organiser' | 'team';

export interface RogaineTodayItem extends TodayItem {
  targetLens: MapLens;
  focusTeamId?: string | null;
  focusControlId?: string | null;
}

/**
 * Build 3–5 ranked Today items:
 * time left, controls near your last punch, held punches, missed mandatory control, teams running overtime.
 */
export function buildTodayItems(
  snapshot: RogaineSnapshot,
  role: MapRole,
  activeTeamId: string | null,
): RogaineTodayItem[] {
  const items: RogaineTodayItem[] = [];
  const activeResult =
    (activeTeamId ? snapshot.teamResults.find((t) => t.team.id === activeTeamId) : null) ??
    snapshot.teamResults[0] ??
    null;

  // 1. Held punches awaiting organiser ruling
  const unruledHeld = snapshot.heldPunches.filter((h) => h.status === 'held');
  if (unruledHeld.length > 0) {
    const first = unruledHeld[0];
    items.push({
      id: `held-${first.punch.id}`,
      title: `${first.team?.name ?? 'Team'} · ${first.control?.code ?? '?'} hop held`,
      meta: `${first.hopDistanceM ?? 0} m in ${Math.round(((first.hopSeconds ?? 0) / 60) * 10) / 10} min (${first.impliedSpeedMs?.toFixed(2) ?? '?'} m/s)`,
      severity: 'bad',
      value: `${first.impliedSpeedMs?.toFixed(1)} m/s`,
      lens: role === 'organiser' ? 'Hop check' : 'Flags',
      targetLens: 'flags',
      focusTeamId: first.team?.id ?? null,
      focusControlId: first.control?.id ?? null,
    });
  }

  // 2. Time left on the dusk clock
  items.push({
    id: 'clock-remaining',
    title: `${snapshot.timeLeftMin} min left on the dusk clock`,
    meta: `Minute ${snapshot.elapsedMin} of ${snapshot.hunt.durationMin} · ${snapshot.hunt.penaltyPerMin} pts/min late penalty`,
    severity: snapshot.timeLeftMin <= 30 ? 'warn' : 'info',
    value: `${snapshot.timeLeftMin}m`,
    lens: 'Time',
    targetLens: 'time',
    focusTeamId: activeResult?.team.id ?? null,
  });

  // 3. Missed mandatory control for active team
  if (activeResult && activeResult.missingMandatoryCodes.length > 0) {
    const code = activeResult.missingMandatoryCodes[0];
    const mc = snapshot.controls.find((c) => c.code === code) ?? null;
    items.push({
      id: `mandatory-${activeResult.team.id}-${code}`,
      title: `Mandatory ${code} still unpunched`,
      meta: `${activeResult.team.name} · unranked until all mandatory controls are punched`,
      severity: 'warn',
      value: mc ? `${mc.points} pts` : 'Req',
      lens: 'Points',
      targetLens: 'points',
      focusTeamId: activeResult.team.id,
      focusControlId: mc?.id ?? null,
    });
  }

  // 4. Nearest unvisited control to active team's last punch
  if (activeResult) {
    const unvisited = snapshot.controls.filter(
      (c) => !activeResult.acceptedControlIds.includes(c.id),
    );
    if (unvisited.length > 0) {
      unvisited.sort(
        (a, b) =>
          distanceM(activeResult.lastPosition.xM, activeResult.lastPosition.yM, a.xM, a.yM) -
          distanceM(activeResult.lastPosition.xM, activeResult.lastPosition.yM, b.xM, b.yM),
      );
      const nearest = unvisited[0];
      const dist = Math.round(
        distanceM(activeResult.lastPosition.xM, activeResult.lastPosition.yM, nearest.xM, nearest.yM),
      );
      items.push({
        id: `nearest-${nearest.id}`,
        title: `Nearest control: ${nearest.code} (${nearest.label})`,
        meta: `${dist} m from ${activeResult.team.name}'s last punch · ${nearest.points} pts`,
        severity: 'ok',
        value: `${dist}m`,
        lens: 'Points',
        targetLens: 'points',
        focusTeamId: activeResult.team.id,
        focusControlId: nearest.id,
      });
    }
  }

  // 5. Overtime team alert
  const lateTeam = snapshot.teamResults.find((t) => t.minutesLate > 0);
  if (lateTeam && items.length < 5) {
    items.push({
      id: `overtime-${lateTeam.team.id}`,
      title: `${lateTeam.team.name} · ${lateTeam.minutesLate} min overtime`,
      meta: `-${lateTeam.overtimePenalty} pts penalty · ${lateTeam.rankingStatus}`,
      severity: lateTeam.rankingStatus === 'disqualified' ? 'bad' : 'warn',
      value: `-${lateTeam.overtimePenalty}`,
      lens: 'Visited',
      targetLens: 'visited',
      focusTeamId: lateTeam.team.id,
    });
  }

  return items.slice(0, 5);
}
