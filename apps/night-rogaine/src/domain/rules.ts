import type { Control, Hunt, Punch, Ruling, Team } from '../model';
import { ROGAINE_CONFIG } from './config';

export type PunchStatus = 'accepted' | 'held' | 'rejected';
export type TeamRankingStatus = 'ranked' | 'unranked' | 'disqualified';

export interface EvaluatedPunch {
  punch: Punch;
  control: Control | null;
  team: Team | null;
  minuteFromStart: number;
  status: PunchStatus;
  reason: string | null;
  ruling: Ruling | null;
  hopFromControl: Control | null;
  hopDistanceM: number | null;
  hopSeconds: number | null;
  impliedSpeedMs: number | null;
  scoredPoints: number;
}

export interface TeamResult {
  team: Team;
  punches: EvaluatedPunch[];
  acceptedControlIds: string[];
  heldCount: number;
  rejectedCount: number;
  rawPoints: number;
  minutesLate: number;
  overtimePenalty: number;
  finalScore: number;
  missingMandatoryCodes: string[];
  rankingStatus: TeamRankingStatus;
  rank: number | null;
  lastPunchAt: string | null;
  lastPosition: { xM: number; yM: number };
}

export interface RoutePlan {
  controls: Control[];
  totalDistanceM: number;
  estimatedSec: number;
  expectedPoints: number;
}

/**
 * Pure synchronous SHA-256 hex digest (UTF-8) so token hashing works identically
 * in browser, Node seed scripts, and Vitest without async WebCrypto race conditions.
 */
export function hashToken(raw: string): string {
  const normalized = raw.trim().toUpperCase();
  const bytes = new TextEncoder().encode(normalized);

  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((n) => n.toString(16).padStart(8, '0'))
    .join('');
}

export function distanceM(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(bx - ax, by - ay);
}

/**
 * Rule 5: Controls must be inside [0, widthM] x [0, heightM] and at least MIN_CONTROL_SPACING_M apart.
 */
export function validateControlPlacement(
  xM: number,
  yM: number,
  existing: readonly Pick<Control, 'id' | 'code' | 'xM' | 'yM'>[],
  widthM: number,
  heightM: number,
  minSpacingM = ROGAINE_CONFIG.MIN_CONTROL_SPACING_M,
): { ok: boolean; reason?: string } {
  if (!Number.isFinite(xM) || !Number.isFinite(yM)) {
    return { ok: false, reason: 'Coordinates must be valid numbers.' };
  }
  if (xM < 0 || xM > widthM || yM < 0 || yM > heightM) {
    return { ok: false, reason: `Control must lie inside the ${widthM} × ${heightM} m ground.` };
  }
  for (const c of existing) {
    const d = distanceM(xM, yM, c.xM, c.yM);
    if (d < minSpacingM) {
      return {
        ok: false,
        reason: `Too close to ${c.code} (${Math.round(d)} m < ${minSpacingM} m minimum spacing).`,
      };
    }
  }
  return { ok: true };
}

/**
 * Rule 4: Orienteering Problem route planner.
 * From (startX, startY), remaining time (sec) and declared speed (m/s),
 * greedily inserts unvisited controls maximizing points / extraDistance,
 * improves with 2-opt edge swaps, and strictly guarantees estimatedSec <= timeLeftSec.
 */
export function planRoute(
  startX: number,
  startY: number,
  timeLeftSec: number,
  speedMs: number,
  unvisited: readonly Control[],
): RoutePlan {
  if (timeLeftSec <= 0 || speedMs <= 0 || unvisited.length === 0) {
    return { controls: [], totalDistanceM: 0, estimatedSec: 0, expectedPoints: 0 };
  }

  const maxDistM = timeLeftSec * speedMs;
  const route: Control[] = [];
  const remaining = [...unvisited];

  const routeDist = (seq: readonly Control[]): number => {
    if (seq.length === 0) return 0;
    let total = distanceM(startX, startY, seq[0].xM, seq[0].yM);
    for (let i = 1; i < seq.length; i++) {
      total += distanceM(seq[i - 1].xM, seq[i - 1].yM, seq[i].xM, seq[i].yM);
    }
    return total;
  };

  // Phase 1: Greedy insertion by points / extraDistance
  while (remaining.length > 0) {
    const currentDist = routeDist(route);
    let bestIdx = -1;
    let bestPos = -1;
    let bestRatio = -1;

    for (let i = 0; i < remaining.length; i++) {
      const cand = remaining[i];
      for (let pos = 0; pos <= route.length; pos++) {
        const prevX = pos === 0 ? startX : route[pos - 1].xM;
        const prevY = pos === 0 ? startY : route[pos - 1].yM;
        let extra: number;
        if (pos === route.length) {
          extra = distanceM(prevX, prevY, cand.xM, cand.yM);
        } else {
          const next = route[pos];
          extra =
            distanceM(prevX, prevY, cand.xM, cand.yM) +
            distanceM(cand.xM, cand.yM, next.xM, next.yM) -
            distanceM(prevX, prevY, next.xM, next.yM);
        }
        const newDist = currentDist + Math.max(0, extra);
        if (newDist > maxDistM + 1e-6) continue;
        // Mandatory controls get a priority boost in insertion ratio
        const weight = cand.kind === 'mandatory' ? cand.points * 1.4 : cand.points;
        const ratio = weight / Math.max(10, extra);
        if (ratio > bestRatio) {
          bestRatio = ratio;
          bestIdx = i;
          bestPos = pos;
        }
      }
    }

    if (bestIdx === -1) break;
    const [picked] = remaining.splice(bestIdx, 1);
    route.splice(bestPos, 0, picked);
  }

  // Phase 2: 2-opt improvement (open path from startX, startY)
  let improved = true;
  let guard = 0;
  while (improved && route.length >= 3 && guard < 40) {
    improved = false;
    guard++;
    const baseDist = routeDist(route);
    for (let i = 0; i < route.length - 1; i++) {
      for (let j = i + 1; j < route.length; j++) {
        const candidate = [
          ...route.slice(0, i),
          ...route.slice(i, j + 1).reverse(),
          ...route.slice(j + 1),
        ];
        const candDist = routeDist(candidate);
        if (candDist + 0.5 < baseDist) {
          route.splice(0, route.length, ...candidate);
          improved = true;
          break;
        }
      }
      if (improved) break;
    }
  }

  // Safety trim if floating-point rounding ever nudged over maxDistM
  while (route.length > 0 && routeDist(route) > maxDistM) {
    route.pop();
  }

  const totalDistanceM = Math.round(routeDist(route));
  const estimatedSec = Math.min(timeLeftSec, Math.round(totalDistanceM / speedMs));
  const expectedPoints = route.reduce((sum, c) => sum + c.points, 0);

  return {
    controls: route,
    totalDistanceM,
    estimatedSec,
    expectedPoints,
  };
}

/**
 * Evaluate all punches, hop checks, overtime penalties, mandatory controls, and team rankings.
 */
export function evaluateHunt(
  hunt: Hunt,
  controls: readonly Control[],
  teams: readonly Team[],
  punches: readonly Punch[],
  rulings: readonly Ruling[],
  nowIso: string,
  config = ROGAINE_CONFIG,
): {
  elapsedMin: number;
  timeLeftMin: number;
  evaluatedPunches: EvaluatedPunch[];
  heldPunches: EvaluatedPunch[];
  teamResults: TeamResult[];
  controlVisitCounts: Map<string, number>;
} {
  const startMs = Date.parse(hunt.startsAt);
  const deadlineMs = startMs + hunt.durationMin * 60_000;
  const hardCloseMs = deadlineMs + config.GRACE_MIN * 60_000;
  const nowMs = Date.parse(nowIso);

  const elapsedMin = Math.max(0, Math.round((nowMs - startMs) / 60_000));
  const timeLeftMin = Math.max(0, Math.round((deadlineMs - nowMs) / 60_000));

  const controlById = new Map(controls.map((c) => [c.id, c]));
  const mandatoryControls = controls.filter((c) => c.kind === 'mandatory');

  // Latest ruling per punchId
  const rulingByPunchId = new Map<string, Ruling>();
  for (const r of rulings) {
    const prev = rulingByPunchId.get(r.punchId);
    if (!prev || r.at >= prev.at) rulingByPunchId.set(r.punchId, r);
  }

  // Group punches by team and sort chronologically
  const punchesByTeam = new Map<string, Punch[]>();
  for (const p of punches) {
    const list = punchesByTeam.get(p.teamId) ?? [];
    list.push(p);
    punchesByTeam.set(p.teamId, list);
  }

  const allEvaluated: EvaluatedPunch[] = [];
  const heldPunches: EvaluatedPunch[] = [];
  const controlVisitCounts = new Map<string, number>();
  const teamResults: TeamResult[] = [];

  for (const team of teams) {
    const teamPunches = [...(punchesByTeam.get(team.id) ?? [])].sort((a, b) =>
      a.at.localeCompare(b.at),
    );

    const seenValidControls = new Set<string>();
    let prevValidPunch: { control: Control; ms: number } | null = null;
    const evalList: EvaluatedPunch[] = [];

    for (const p of teamPunches) {
      const control = controlById.get(p.controlId) ?? null;
      const pMs = Date.parse(p.at);
      const minuteFromStart = Math.round((pMs - startMs) / 60_000);
      const ruling = rulingByPunchId.get(p.id) ?? null;

      let status: PunchStatus = 'accepted';
      let reason: string | null = null;
      let hopFromControl: Control | null = null;
      let hopDistanceM: number | null = null;
      let hopSeconds: number | null = null;
      let impliedSpeedMs: number | null = null;

      // Rule 1: Valid punch checks
      if (!control) {
        status = 'rejected';
        reason = 'Unknown control.';
      } else if (p.tokenHash !== control.tokenHash) {
        status = 'rejected';
        reason = 'Invalid control token.';
      } else if (pMs < startMs) {
        status = 'rejected';
        reason = 'Punched before hunt start.';
      } else if (pMs > hardCloseMs) {
        status = 'rejected';
        reason = `Punched more than ${config.GRACE_MIN} min past finish deadline.`;
      } else if (seenValidControls.has(control.id)) {
        status = 'rejected';
        reason = `Duplicate punch: ${control.code} was already visited by ${team.name}.`;
      } else {
        // Rule 2: Plausible hop check against previous non-rejected punch
        if (prevValidPunch) {
          hopFromControl = prevValidPunch.control;
          hopDistanceM = Math.round(
            distanceM(prevValidPunch.control.xM, prevValidPunch.control.yM, control.xM, control.yM),
          );
          hopSeconds = Math.max(1, Math.round((pMs - prevValidPunch.ms) / 1000));
          impliedSpeedMs = Math.round((hopDistanceM / hopSeconds) * 100) / 100;

          if (impliedSpeedMs > config.MAX_SPEED_MS) {
            if (ruling?.outcome === 'accepted') {
              status = 'accepted';
              reason = `Cleared by organiser (${impliedSpeedMs.toFixed(2)} m/s hop).`;
            } else if (ruling?.outcome === 'rejected') {
              status = 'rejected';
              reason = `Rejected by organiser: implausible hop (${impliedSpeedMs.toFixed(2)} m/s > ${config.MAX_SPEED_MS} m/s).`;
            } else {
              status = 'held';
              reason = `Held for organiser: ${hopDistanceM} m in ${Math.round(hopSeconds / 60 * 10) / 10} min (${impliedSpeedMs.toFixed(2)} m/s > ${config.MAX_SPEED_MS} m/s).`;
            }
          }
        }

        if (status === 'accepted') {
          seenValidControls.add(control.id);
          prevValidPunch = { control, ms: pMs };
        } else if (status === 'held') {
          // A held punch still occupies that control slot until ruled; don't let it score yet
          seenValidControls.add(control.id);
          prevValidPunch = { control, ms: pMs };
        }
      }

      const scoredPoints = status === 'accepted' && control ? control.points : 0;
      const ev: EvaluatedPunch = {
        punch: p,
        control,
        team,
        minuteFromStart,
        status,
        reason,
        ruling,
        hopFromControl,
        hopDistanceM,
        hopSeconds,
        impliedSpeedMs,
        scoredPoints,
      };

      evalList.push(ev);
      allEvaluated.push(ev);
      if (status === 'held' || (impliedSpeedMs != null && impliedSpeedMs > config.MAX_SPEED_MS)) {
        heldPunches.push(ev);
      }
      if (status === 'accepted' && control) {
        controlVisitCounts.set(control.id, (controlVisitCounts.get(control.id) ?? 0) + 1);
      }
    }

    // Rule 3: Score, overtime penalty, disqualification, mandatory check
    const acceptedList = evalList.filter((e) => e.status === 'accepted' && e.control != null);
    const acceptedControlIds = acceptedList.map((e) => e.control!.id);
    const rawPoints = acceptedList.reduce((s, e) => s + e.scoredPoints, 0);

    const lastNonRejected = [...evalList].reverse().find((e) => e.status !== 'rejected') ?? null;
    const lastPunchAt = lastNonRejected?.punch.at ?? null;
    const lastMs = lastPunchAt ? Date.parse(lastPunchAt) : startMs;
    const lateMs = Math.max(0, lastMs - deadlineMs);
    const minutesLate = lateMs > 0 ? Math.ceil(lateMs / 60_000) : 0;
    const overtimePenalty = minutesLate * hunt.penaltyPerMin;
    const finalScore = Math.max(0, rawPoints - overtimePenalty);

    const missingMandatoryCodes = mandatoryControls
      .filter((mc) => !acceptedControlIds.includes(mc.id))
      .map((mc) => mc.code);

    let rankingStatus: TeamRankingStatus = 'ranked';
    if (minutesLate > config.GRACE_MIN) {
      rankingStatus = 'disqualified';
    } else if (missingMandatoryCodes.length > 0) {
      rankingStatus = 'unranked';
    }

    const lastPosition = lastNonRejected?.control
      ? { xM: lastNonRejected.control.xM, yM: lastNonRejected.control.yM }
      : { xM: Math.round(hunt.widthM / 2), yM: Math.round(hunt.heightM / 2) };

    teamResults.push({
      team,
      punches: evalList,
      acceptedControlIds,
      heldCount: evalList.filter((e) => e.status === 'held').length,
      rejectedCount: evalList.filter((e) => e.status === 'rejected').length,
      rawPoints,
      minutesLate,
      overtimePenalty,
      finalScore,
      missingMandatoryCodes,
      rankingStatus,
      rank: null,
      lastPunchAt,
      lastPosition,
    });
  }

  // Rank teams: ranked first (by finalScore desc, then earlier finish asc), then unranked, then disqualified
  const statusOrder: Record<TeamRankingStatus, number> = { ranked: 0, unranked: 1, disqualified: 2 };
  teamResults.sort((a, b) => {
    if (statusOrder[a.rankingStatus] !== statusOrder[b.rankingStatus]) {
      return statusOrder[a.rankingStatus] - statusOrder[b.rankingStatus];
    }
    if (b.finalScore !== a.finalScore) return b.finalScore - a.finalScore;
    return (a.lastPunchAt ?? '').localeCompare(b.lastPunchAt ?? '');
  });

  let nextRank = 1;
  for (const tr of teamResults) {
    if (tr.rankingStatus === 'ranked') {
      tr.rank = nextRank++;
    }
  }

  // Sort heldPunches: unruled first, then highest implied speed
  heldPunches.sort((a, b) => {
    const aPend = a.status === 'held' ? 0 : 1;
    const bPend = b.status === 'held' ? 0 : 1;
    if (aPend !== bPend) return aPend - bPend;
    return (b.impliedSpeedMs ?? 0) - (a.impliedSpeedMs ?? 0);
  });

  // Sort allEvaluated newest first
  allEvaluated.sort((a, b) => b.punch.at.localeCompare(a.punch.at));

  return {
    elapsedMin,
    timeLeftMin,
    evaluatedPunches: allEvaluated,
    heldPunches,
    teamResults,
    controlVisitCounts,
  };
}
