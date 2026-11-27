import type { DataStore } from '@x10/shared/data';
import type { SeedContext } from '@x10/shared/runtime';

import type { ControlKind, Schema } from './model';
import { hashToken } from './domain/rules';

export interface SeedControlSpec {
  code: string;
  label: string;
  xM: number;
  yM: number;
  points: number;
  kind: ControlKind;
  token: string;
}

/** Deterministic 18-control campus course (1200 x 900 m): 2 mandatory, 3 bonus, 13 standard. */
export const SEED_CONTROLS: SeedControlSpec[] = [
  { code: 'M1', label: 'North Ridge Cairn', xM: 280, yM: 190, points: 50, kind: 'mandatory', token: 'CAIRN-101' },
  { code: 'M2', label: 'East Pond Footbridge', xM: 960, yM: 660, points: 50, kind: 'mandatory', token: 'BRIDGE-202' },
  { code: 'B1', label: 'Observatory Dome', xM: 150, yM: 110, points: 90, kind: 'bonus', token: 'DOME-901' },
  { code: 'B2', label: 'Old Quarry Overlook', xM: 1080, yM: 150, points: 80, kind: 'bonus', token: 'QUARRY-802' },
  { code: 'B3', label: 'South Pine Knoll', xM: 210, yM: 790, points: 80, kind: 'bonus', token: 'KNOLL-803' },
  { code: 'C01', label: 'West Gate Birch', xM: 140, yM: 430, points: 30, kind: 'standard', token: 'BIRCH-301' },
  { code: 'C02', label: 'Clocktower Courtyard', xM: 450, yM: 360, points: 20, kind: 'standard', token: 'CLOCK-201' },
  { code: 'C03', label: 'Botanical Glasshouse', xM: 560, yM: 210, points: 40, kind: 'standard', token: 'GLASS-401' },
  { code: 'C04', label: 'Cedar Trail Junction', xM: 720, yM: 280, points: 30, kind: 'standard', token: 'CEDAR-304' },
  { code: 'C05', label: 'East Meadow Stiles', xM: 880, yM: 220, points: 50, kind: 'standard', token: 'MEADOW-505' },
  { code: 'C06', label: 'Boathouse Slipway', xM: 840, yM: 470, points: 40, kind: 'standard', token: 'BOAT-406' },
  { code: 'C07', label: 'Granite Boulder Field', xM: 1050, yM: 420, points: 60, kind: 'standard', token: 'GRANITE-607' },
  { code: 'C08', label: 'Central Lawn Sundial', xM: 610, yM: 510, points: 20, kind: 'standard', token: 'SUNDIAL-208' },
  { code: 'C09', label: 'Library Archway', xM: 410, yM: 560, points: 30, kind: 'standard', token: 'ARCH-309' },
  { code: 'C10', label: 'Birch Hollow Culvert', xM: 260, yM: 610, points: 40, kind: 'standard', token: 'HOLLOW-410' },
  { code: 'C11', label: 'Mill Stream Weir', xM: 530, yM: 730, points: 50, kind: 'standard', token: 'WEIR-511' },
  { code: 'C12', label: 'Cricket Pavilion Porch', xM: 740, yM: 710, points: 40, kind: 'standard', token: 'PAVILION-412' },
  { code: 'C13', label: 'Orchard Stone Wall', xM: 1040, yM: 780, points: 60, kind: 'standard', token: 'ORCHARD-613' },
];

export const SEED_TOKEN_BY_CODE: Record<string, string> = Object.fromEntries(
  SEED_CONTROLS.map((c) => [c.code, c.token]),
);

interface SeedTeamPlan {
  name: string;
  captainSub: string;
  captainName: string;
  speedMs: number;
  /** Ordered visits as [controlCode, minutesAfterStart]. */
  visits: [string, number][];
}

const TEAM_PLANS: SeedTeamPlan[] = [
  {
    name: 'Magenta Compass',
    captainSub: 'demo-captain',
    captainName: 'Maya Morales',
    speedMs: 1.7,
    visits: [
      ['C08', 6],
      ['C02', 14],
      ['C03', 23],
      ['M1', 34],
      ['B1', 44],
      ['C01', 56],
      ['C10', 65],
    ],
  },
  {
    name: 'Frostbite Four',
    captainSub: 'demo-frostbite',
    captainName: 'Owen Park',
    speedMs: 1.8,
    visits: [
      ['C08', 7],
      ['C09', 16],
      ['C10', 25],
      ['C01', 35],
      ['M1', 45],
      // Implausible hop: M1 (280,190) -> C07 (1050,420) = 804 m in 4 min (240s) = 3.35 m/s > 3.2 m/s -> HELD!
      ['C07', 49],
      ['C06', 59],
      ['M2', 68],
    ],
  },
  {
    name: 'Lantern Bearings',
    captainSub: 'u-cap-3',
    captainName: 'Nadia Lind',
    speedMs: 1.65,
    visits: [
      ['C08', 5],
      ['C06', 15],
      ['C04', 24],
      ['C05', 33],
      ['B2', 43],
      ['C07', 54],
      ['M2', 64],
    ],
  },
  {
    name: 'Contour Syndicate',
    captainSub: 'u-cap-4',
    captainName: 'Tariq Hassan',
    speedMs: 1.55,
    visits: [
      ['C02', 9],
      ['M1', 20],
      ['C03', 31],
      ['C04', 41],
      ['C06', 51],
      ['C12', 62],
      ['M2', 69],
    ],
  },
  {
    name: 'Twilight Azimuth',
    captainSub: 'u-cap-5',
    captainName: 'Sora Sato',
    speedMs: 1.6,
    visits: [
      ['C09', 8],
      ['C11', 18],
      ['B3', 30],
      ['C10', 42],
      ['C02', 53],
      ['C03', 64],
    ],
  },
  {
    name: 'Nightjar Runners',
    captainSub: 'u-cap-6',
    captainName: 'Liam Gallagher',
    speedMs: 1.75,
    visits: [
      ['C08', 5],
      ['C12', 14],
      ['M2', 23],
      ['C13', 32],
      ['C07', 44],
      ['C05', 55],
      ['C04', 65],
    ],
  },
  {
    name: 'Dusk Striders',
    captainSub: 'u-cap-7',
    captainName: 'Elena Vance',
    speedMs: 1.45,
    visits: [
      ['C02', 11],
      ['M1', 24],
      ['C03', 37],
      ['C04', 50],
      ['C06', 63],
      ['M2', 187], // 7 minutes overtime -> -70 pts penalty demonstrated in Finish Chute
    ],
  },
];

/**
 * Deterministic seed for Night Rogaine:
 * Hunt 70 min into a 180-min run, 18 controls (2 mandatory, 3 bonus), 7 teams,
 * ~50 punches, 1 implausible hop (held), 1 team with overtime finish.
 */
export async function seed(store: DataStore<Schema>, ctx: SeedContext): Promise<void> {
  const nowMs = ctx.now instanceof Date ? ctx.now.getTime() : Date.parse(String(ctx.now));
  const startsAtMs = nowMs - 70 * 60_000;

  const hunt = await store.repo('Hunt').create({
    name: 'Solstice Campus Night Rogaine',
    startsAt: new Date(startsAtMs).toISOString(),
    durationMin: 180,
    organiserSub: 'demo-organiser',
    widthM: 1200,
    heightM: 900,
    penaltyPerMin: 10,
    status: 'running',
  });

  const controlRepo = store.repo('Control');
  const controlByCode = new Map<string, { id: string; tokenHash: string }>();

  for (const c of SEED_CONTROLS) {
    const tokenHash = hashToken(c.token);
    const created = await controlRepo.create({
      huntId: hunt.id,
      organiserSub: 'demo-organiser',
      code: c.code,
      label: c.label,
      xM: c.xM,
      yM: c.yM,
      points: c.points,
      kind: c.kind,
      tokenHash,
    });
    controlByCode.set(c.code, { id: created.id, tokenHash });
  }

  const teamRepo = store.repo('Team');
  const punchRepo = store.repo('Punch');

  for (const plan of TEAM_PLANS) {
    const team = await teamRepo.create({
      huntId: hunt.id,
      name: plan.name,
      captainSub: plan.captainSub,
      captainName: plan.captainName,
      speedMs: plan.speedMs,
    });

    for (const [code, minOffset] of plan.visits) {
      const ctrl = controlByCode.get(code);
      if (!ctrl) continue;
      await punchRepo.create({
        huntId: hunt.id,
        teamId: team.id,
        controlId: ctrl.id,
        captainSub: plan.captainSub,
        at: new Date(startsAtMs + minOffset * 60_000).toISOString(),
        tokenHash: ctrl.tokenHash,
      });
    }
  }
}
