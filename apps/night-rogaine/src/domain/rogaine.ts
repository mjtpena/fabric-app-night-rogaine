import { PermissionError, RuleError, type DataStore } from '@x10/shared/data';
import type { Person } from '@x10/shared/identity';

import type { Control, ControlKind, Hunt, Punch, Ruling, RulingOutcome, Schema, Team } from '../model';
import { limits } from '../model';
import {
  evaluateHunt,
  hashToken,
  validateControlPlacement,
  type EvaluatedPunch,
  type TeamResult,
} from './rules';

export interface RogaineSnapshot {
  hunt: Hunt;
  controls: Control[];
  teams: Team[];
  punches: Punch[];
  rulings: Ruling[];
  elapsedMin: number;
  timeLeftMin: number;
  evaluatedPunches: EvaluatedPunch[];
  heldPunches: EvaluatedPunch[];
  teamResults: TeamResult[];
  controlVisitCounts: Map<string, number>;
  nowIso: string;
}

export async function loadRogaineSnapshot(
  store: DataStore<Schema>,
  nowIso: string = new Date().toISOString(),
): Promise<RogaineSnapshot | null> {
  const [hunts, controls, teams, punches, rulings] = await Promise.all([
    store.repo('Hunt').list(),
    store.repo('Control').list(),
    store.repo('Team').list(),
    store.repo('Punch').list(),
    store.repo('Ruling').list(),
  ]);

  const hunt = hunts[0];
  if (!hunt) return null;

  const evaluated = evaluateHunt(hunt, controls, teams, punches, rulings, nowIso);

  return {
    hunt,
    controls,
    teams,
    punches,
    rulings,
    ...evaluated,
    nowIso,
  };
}

export interface SubmitPunchInput {
  huntId: string;
  teamId: string;
  controlId: string;
  rawToken: string;
}

/**
 * Submit an immutable checkpoint punch. Even invalid/duplicate/fast-hop punches are stored
 * and immediately evaluated per Rule 1 & Rule 2 so the audit trail stays intact.
 */
export async function submitPunch(
  store: DataStore<Schema>,
  me: Person,
  input: SubmitPunchInput,
  nowIso: string = new Date().toISOString(),
): Promise<Punch> {
  const team = await store.repo('Team').get(input.teamId);
  if (!team) throw new RuleError('Team not found.');
  if (team.captainSub !== me.sub && !me.isAdmin) {
    throw new PermissionError('Only the team captain can punch controls for this team.');
  }
  if (!input.rawToken.trim()) {
    throw new RuleError('Enter the printed control token.');
  }

  return store.repo('Punch').create({
    huntId: input.huntId,
    teamId: input.teamId,
    controlId: input.controlId,
    captainSub: me.sub,
    at: nowIso,
    tokenHash: hashToken(input.rawToken),
  });
}

export interface SubmitRulingInput {
  huntId: string;
  punchId: string;
  outcome: RulingOutcome;
  note: string;
}

export async function submitRuling(
  store: DataStore<Schema>,
  me: Person,
  input: SubmitRulingInput,
  nowIso: string = new Date().toISOString(),
): Promise<Ruling> {
  if (!me.isAdmin) {
    throw new PermissionError('Only the Organiser can issue rulings on held punches.');
  }
  const trimmed = input.note.trim();
  if (trimmed.length > limits.rulingNote.max) {
    throw new RuleError(`Note must be at most ${limits.rulingNote.max} characters.`);
  }
  return store.repo('Ruling').create({
    huntId: input.huntId,
    punchId: input.punchId,
    organiserSub: me.sub,
    outcome: input.outcome,
    note: trimmed.length > 0 ? trimmed : null,
    at: nowIso,
  });
}

export interface CreateControlInput {
  huntId: string;
  code: string;
  label: string;
  xM: number;
  yM: number;
  points: number;
  kind: ControlKind;
  rawToken: string;
}

export async function createControl(
  store: DataStore<Schema>,
  me: Person,
  input: CreateControlInput,
): Promise<Control> {
  if (!me.isAdmin) {
    throw new PermissionError('Only the Organiser can place controls.');
  }
  const hunt = await store.repo('Hunt').get(input.huntId);
  if (!hunt) throw new RuleError('Hunt not found.');

  const existing = (await store.repo('Control').list()).filter((c) => c.huntId === input.huntId);
  const check = validateControlPlacement(input.xM, input.yM, existing, hunt.widthM, hunt.heightM);
  if (!check.ok) {
    throw new RuleError(check.reason ?? 'Invalid control placement.');
  }
  const code = input.code.trim().toUpperCase();
  if (code.length < 1 || code.length > limits.controlCode.max) {
    throw new RuleError(`Control code must be 1–${limits.controlCode.max} characters.`);
  }
  if (existing.some((c) => c.code.toUpperCase() === code)) {
    throw new RuleError(`Control code ${code} already exists.`);
  }
  const label = input.label.trim();
  if (label.length < 1 || label.length > limits.controlLabel.max) {
    throw new RuleError(`Control label must be 1–${limits.controlLabel.max} characters.`);
  }

  return store.repo('Control').create({
    huntId: input.huntId,
    organiserSub: me.sub,
    code,
    label,
    xM: Math.round(input.xM),
    yM: Math.round(input.yM),
    points: Math.max(10, Math.round(input.points)),
    kind: input.kind,
    tokenHash: hashToken(input.rawToken),
  });
}
