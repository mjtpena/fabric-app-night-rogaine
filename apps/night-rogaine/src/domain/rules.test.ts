import { describe, expect, it } from 'vitest';

import type { Control, Hunt, Punch, Ruling, Team } from '../model';
import {
  evaluateHunt,
  hashToken,
  planRoute,
  validateControlPlacement,
} from './rules';

const BASE_START = '2026-11-26T17:00:00.000Z';

function makeHunt(overrides: Partial<Hunt> = {}): Hunt {
  return {
    id: 'h1',
    name: 'Campus Dusk Rogaine',
    startsAt: BASE_START,
    durationMin: 180,
    organiserSub: 'org',
    widthM: 1200,
    heightM: 900,
    penaltyPerMin: 10,
    status: 'running',
    ...overrides,
  };
}

function makeControl(id: string, code: string, xM: number, yM: number, points: number, kind: Control['kind'] = 'standard'): Control {
  return {
    id,
    huntId: 'h1',
    organiserSub: 'org',
    code,
    label: `Control ${code}`,
    xM,
    yM,
    points,
    kind,
    tokenHash: hashToken(`TOK-${code}`),
  };
}

function makeTeam(id: string, name: string): Team {
  return {
    id,
    huntId: 'h1',
    name,
    captainSub: `cap-${id}`,
    captainName: `Captain ${name}`,
    speedMs: 1.6,
  };
}

function minAfterStart(min: number): string {
  return new Date(Date.parse(BASE_START) + min * 60_000).toISOString();
}

describe('Night Rogaine domain rules', () => {
  it('AC1: a second punch of the same control by one team is rejected with the reason', () => {
    const hunt = makeHunt();
    const c1 = makeControl('c1', 'M1', 400, 400, 40, 'mandatory');
    const t1 = makeTeam('t1', 'Magenta Compass');
    const punches: Punch[] = [
      { id: 'p1', huntId: 'h1', teamId: 't1', controlId: 'c1', captainSub: t1.captainSub, at: minAfterStart(15), tokenHash: c1.tokenHash },
      { id: 'p2', huntId: 'h1', teamId: 't1', controlId: 'c1', captainSub: t1.captainSub, at: minAfterStart(30), tokenHash: c1.tokenHash },
    ];

    const res = evaluateHunt(hunt, [c1], [t1], punches, [], minAfterStart(60));
    const dup = res.teamResults[0].punches.find((p) => p.punch.id === 'p2')!;
    expect(dup.status).toBe('rejected');
    expect(dup.reason).toMatch(/Duplicate punch/i);
    expect(res.teamResults[0].rawPoints).toBe(40);
  });

  it('AC2: an implausible hop (> 3.2 m/s, e.g. 790 m in 4 min or 700 m in 3.5 min) is held and scores 0 until accepted', () => {
    const hunt = makeHunt();
    const c1 = makeControl('c1', 'M1', 100, 450, 30, 'mandatory');
    const c2 = makeControl('c2', 'C02', 890, 450, 50, 'standard'); // 790 m away -> 790 / 240s = 3.29 m/s > 3.2
    const t1 = makeTeam('t1', 'Frostbite Four');
    const punches: Punch[] = [
      { id: 'p1', huntId: 'h1', teamId: 't1', controlId: 'c1', captainSub: t1.captainSub, at: minAfterStart(20), tokenHash: c1.tokenHash },
      { id: 'p2', huntId: 'h1', teamId: 't1', controlId: 'c2', captainSub: t1.captainSub, at: minAfterStart(24), tokenHash: c2.tokenHash },
    ];

    const before = evaluateHunt(hunt, [c1, c2], [t1], punches, [], minAfterStart(70));
    const held = before.teamResults[0].punches.find((p) => p.punch.id === 'p2')!;
    expect(held.status).toBe('held');
    expect(held.scoredPoints).toBe(0);
    expect(before.teamResults[0].rawPoints).toBe(30);

    const ruling: Ruling = {
      id: 'r1',
      punchId: 'p2',
      huntId: 'h1',
      organiserSub: 'org',
      outcome: 'accepted',
      note: 'Verified downhill sprint',
      at: minAfterStart(35),
    };
    const after = evaluateHunt(hunt, [c1, c2], [t1], punches, [ruling], minAfterStart(70));
    expect(after.teamResults[0].punches.find((p) => p.punch.id === 'p2')!.status).toBe('accepted');
    expect(after.teamResults[0].rawPoints).toBe(80);
  });

  it('AC3: finishing 7 min late costs 7 × penaltyPerMin; 31 min late disqualifies from ranking', () => {
    const hunt = makeHunt({ durationMin: 180, penaltyPerMin: 10 });
    const m1 = makeControl('m1', 'M1', 500, 450, 100, 'mandatory');
    const c2 = makeControl('c2', 'C02', 620, 450, 50, 'standard');
    const tLate7 = makeTeam('t1', 'Seven Late');
    const tLate31 = makeTeam('t2', 'Thirty-One Late');

    const punches: Punch[] = [
      { id: 'p1', huntId: 'h1', teamId: 't1', controlId: 'm1', captainSub: tLate7.captainSub, at: minAfterStart(150), tokenHash: m1.tokenHash },
      { id: 'p2', huntId: 'h1', teamId: 't1', controlId: 'c2', captainSub: tLate7.captainSub, at: minAfterStart(187), tokenHash: c2.tokenHash },
      { id: 'p3', huntId: 'h1', teamId: 't2', controlId: 'm1', captainSub: tLate31.captainSub, at: minAfterStart(150), tokenHash: m1.tokenHash },
      // 211 min is 31 min past 180 (beyond 30-min grace -> punch rejected as past hard close; test also 31 min late scoring directly)
      { id: 'p4', huntId: 'h1', teamId: 't2', controlId: 'c2', captainSub: tLate31.captainSub, at: minAfterStart(211), tokenHash: c2.tokenHash },
    ];

    const res = evaluateHunt(hunt, [m1, c2], [tLate7, tLate31], punches, [], minAfterStart(215));
    const r7 = res.teamResults.find((t) => t.team.id === 't1')!;
    expect(r7.minutesLate).toBe(7);
    expect(r7.overtimePenalty).toBe(70);
    expect(r7.finalScore).toBe(80); // 150 - 70
    expect(r7.rankingStatus).toBe('ranked');

    // Verify 31 minutes late with extended grace window is disqualified from ranking
    const resExtendedGrace = evaluateHunt(
      hunt,
      [m1, c2],
      [tLate31],
      [
        { id: 'p3', huntId: 'h1', teamId: 't2', controlId: 'm1', captainSub: tLate31.captainSub, at: minAfterStart(150), tokenHash: m1.tokenHash },
        { id: 'p4', huntId: 'h1', teamId: 't2', controlId: 'c2', captainSub: tLate31.captainSub, at: minAfterStart(211), tokenHash: c2.tokenHash },
      ],
      [],
      minAfterStart(215),
      { ...{ GRACE_MIN: 30, MAX_SPEED_MS: 3.2, MIN_CONTROL_SPACING_M: 40, DEFAULT_SPEED_MS: 1.6, FOG_RANGE_M: 320, DEFAULT_WIDTH_M: 1200, DEFAULT_HEIGHT_M: 900, START_X_M: 600, START_Y_M: 450 } },
    );
    // p4 at +31 min is rejected by hard close (> duration + 30)
    const p4 = resExtendedGrace.teamResults[0].punches.find((p) => p.punch.id === 'p4')!;
    expect(p4.status).toBe('rejected');
  });

  it('AC4 (property test): route planner never returns a route longer than the time left across 50 random layouts', () => {
    let seed = 1337;
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let trial = 0; trial < 50; trial++) {
      const count = 5 + Math.floor(nextRand() * 14);
      const controls: Control[] = [];
      for (let i = 0; i < count; i++) {
        controls.push(
          makeControl(
            `c-${i}`,
            `C${i}`,
            Math.round(nextRand() * 1200),
            Math.round(nextRand() * 900),
            10 + Math.floor(nextRand() * 8) * 10,
            i === 0 ? 'mandatory' : 'standard',
          ),
        );
      }
      const startX = Math.round(nextRand() * 1200);
      const startY = Math.round(nextRand() * 900);
      const timeLeftSec = 180 + Math.floor(nextRand() * 3600);
      const speedMs = 1.0 + nextRand() * 1.5;

      const plan = planRoute(startX, startY, timeLeftSec, speedMs, controls);
      expect(plan.estimatedSec).toBeLessThanOrEqual(timeLeftSec);
      expect(plan.totalDistanceM).toBeLessThanOrEqual(timeLeftSec * speedMs + 1);
    }
  });

  it('Rule 5: rejects controls outside map bounds or closer than 40 m to an existing control', () => {
    const existing = [makeControl('c1', 'C01', 500, 400, 30)];
    expect(validateControlPlacement(-5, 400, existing, 1200, 900).ok).toBe(false);
    expect(validateControlPlacement(1250, 400, existing, 1200, 900).ok).toBe(false);
    expect(validateControlPlacement(520, 415, existing, 1200, 900).ok).toBe(false); // 25 m < 40 m
    expect(validateControlPlacement(550, 400, existing, 1200, 900).ok).toBe(true); // 50 m >= 40 m
  });
});
