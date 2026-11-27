/**
 * App data types and runtime entity definitions. Kept in step with rayfin/data/*.ts.
 */
import type { EntityDefs } from '@x10/shared/data';
import { AppMarkerDef, PersonDef, type AppMarker, type Person } from '@x10/shared/identity';

export type HuntStatus = 'planned' | 'running' | 'finished';
export type ControlKind = 'standard' | 'bonus' | 'mandatory';
export type RulingOutcome = 'accepted' | 'rejected';

export const limits = {
  huntName: { min: 3, max: 80 },
  controlCode: { min: 1, max: 6 },
  controlLabel: { min: 1, max: 60 },
  teamName: { min: 3, max: 40 },
  captainName: { min: 1, max: 100 },
  rulingNote: { max: 200 },
} as const;

export interface Hunt {
  id: string;
  name: string;
  startsAt: string;
  durationMin: number;
  organiserSub: string;
  widthM: number;
  heightM: number;
  penaltyPerMin: number;
  status: HuntStatus;
}

export interface Control {
  id: string;
  huntId: string;
  organiserSub: string;
  code: string;
  label: string;
  xM: number;
  yM: number;
  points: number;
  kind: ControlKind;
  tokenHash: string;
}

export interface Team {
  id: string;
  huntId: string;
  name: string;
  captainSub: string;
  captainName: string;
  speedMs: number;
}

export interface Punch {
  id: string;
  huntId: string;
  teamId: string;
  controlId: string;
  captainSub: string;
  at: string;
  tokenHash: string;
}

export interface Ruling {
  id: string;
  punchId: string;
  huntId: string;
  organiserSub: string;
  outcome: RulingOutcome;
  note: string | null;
  at: string;
}

export type Schema = {
  Person: Person;
  AppMarker: AppMarker;
  Hunt: Hunt;
  Control: Control;
  Team: Team;
  Punch: Punch;
  Ruling: Ruling;
};

export const defs: EntityDefs<Schema> = {
  Person: PersonDef,
  AppMarker: AppMarkerDef,
  Hunt: {
    name: 'Hunt',
    fields: {
      id: 'uuid',
      name: 'text',
      startsAt: 'date',
      durationMin: 'int',
      organiserSub: 'text',
      widthM: 'int',
      heightM: 'int',
      penaltyPerMin: 'int',
      status: 'set',
    },
  },
  Control: {
    name: 'Control',
    fields: {
      id: 'uuid',
      huntId: 'uuid',
      organiserSub: 'text',
      code: 'text',
      label: 'text',
      xM: 'int',
      yM: 'int',
      points: 'int',
      kind: 'set',
      tokenHash: 'text',
    },
  },
  Team: {
    name: 'Team',
    fields: {
      id: 'uuid',
      huntId: 'uuid',
      name: 'text',
      captainSub: 'text',
      captainName: 'text',
      speedMs: 'decimal',
    },
  },
  Punch: {
    name: 'Punch',
    fields: {
      id: 'uuid',
      huntId: 'uuid',
      teamId: 'uuid',
      controlId: 'uuid',
      captainSub: 'text',
      at: 'date',
      tokenHash: 'text',
    },
  },
  Ruling: {
    name: 'Ruling',
    fields: {
      id: 'uuid',
      punchId: 'uuid',
      huntId: 'uuid',
      organiserSub: 'text',
      outcome: 'set',
      note: 'text',
      at: 'date',
    },
  },
};
