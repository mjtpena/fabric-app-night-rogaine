import { useCallback, useMemo, useState, type FormEvent } from 'react';
import { useApp } from '@x10/shared/runtime';
import { useAsync, usePolling } from '@x10/shared/lib';
import {
  Badge,
  Button,
  Callout,
  Card,
  DataState,
  Field,
  InlineError,
  Input,
  PageHeader,
  Section,
  Select,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import type { Schema } from '../model';
import { loadRogaineSnapshot, submitPunch } from '../domain/rogaine';
import { SEED_TOKEN_BY_CODE } from '../seed';

export function PunchCardPage() {
  const { store, me } = useApp<Schema>();
  const loader = useCallback(() => loadRogaineSnapshot(store), [store]);
  const state = useAsync(loader, [loader]);
  usePolling(state.reload, 5000);

  const snapshot = state.data ?? null;

  const myTeam = useMemo(() => {
    if (!snapshot) return null;
    return snapshot.teams.find((t) => t.captainSub === me.sub) ?? snapshot.teams[0] ?? null;
  }, [snapshot, me.sub]);

  const [teamId, setTeamId] = useState<string>('');
  const [controlId, setControlId] = useState<string>('');
  const [rawToken, setRawToken] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [lastOutcome, setLastOutcome] = useState<{ status: string; message: string } | null>(null);

  const effectiveTeamId = teamId || myTeam?.id || '';
  const effectiveControlId = controlId || snapshot?.controls[0]?.id || '';
  const selectedControl = snapshot?.controls.find((c) => c.id === effectiveControlId) ?? null;
  const teamResult = snapshot?.teamResults.find((t) => t.team.id === effectiveTeamId) ?? null;

  const handlePunch = async (e: FormEvent) => {
    e.preventDefault();
    if (!snapshot || !effectiveTeamId || !effectiveControlId) return;
    setErr(null);
    setLastOutcome(null);
    setSaving(true);
    try {
      const created = await submitPunch(store, me, {
        huntId: snapshot.hunt.id,
        teamId: effectiveTeamId,
        controlId: effectiveControlId,
        rawToken,
      });
      await state.reload();
      const fresh = await loadRogaineSnapshot(store);
      const ev = fresh?.evaluatedPunches.find((p) => p.punch.id === created.id);
      if (ev) {
        setLastOutcome({
          status: ev.status,
          message:
            ev.status === 'accepted'
              ? `Punched ${ev.control?.code} (+${ev.scoredPoints} pts).`
              : ev.reason ?? `Punch marked ${ev.status}.`,
        });
      }
      setRawToken('');
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : 'Unable to submit punch.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6">
      <PageHeader
        title="Punch Card"
        subtitle="One-tap checkpoint token punch with instant time-window, duplicate, and hop-speed checks"
      />

      <DataState state={state}>
        {(snap) => {
          if (!snap || !teamResult) return null;
          const demoToken = selectedControl ? SEED_TOKEN_BY_CODE[selectedControl.code] : undefined;
          return (
            <>
              <StatStrip>
                <Stat label="Team" value={teamResult.team.name} hint={`Captain ${teamResult.team.captainName}`} />
                <Stat label="Current score" value={`${teamResult.finalScore} pts`} hint={`${teamResult.acceptedControlIds.length} controls punched`} />
                <Stat label="Time remaining" value={`${snap.timeLeftMin} min`} hint={`Minute ${snap.elapsedMin} of ${snap.hunt.durationMin}`} />
                <Stat
                  label="Mandatory controls"
                  value={teamResult.missingMandatoryCodes.length === 0 ? 'All cleared' : `Missing ${teamResult.missingMandatoryCodes.join(', ')}`}
                  hint={teamResult.rankingStatus}
                />
              </StatStrip>

              <div className="grid gap-6 md:grid-cols-[1.1fr_0.9fr]">
                <Section title="Punch a checkpoint">
                  <Card>
                    <form onSubmit={handlePunch} className="space-y-4">
                      {me.isAdmin && (
                        <Field label="Team" htmlFor="punch-team">
                          <Select
                            id="punch-team"
                            value={effectiveTeamId}
                            onChange={(e) => setTeamId(e.target.value)}
                          >
                            {snap.teams.map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.name} ({t.captainName})
                              </option>
                            ))}
                          </Select>
                        </Field>
                      )}

                      <Field label="Control" htmlFor="punch-control">
                        <Select
                          id="punch-control"
                          value={effectiveControlId}
                          onChange={(e) => setControlId(e.target.value)}
                        >
                          {snap.controls.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.code} — {c.label} ({c.points} pts · {c.kind})
                            </option>
                          ))}
                        </Select>
                      </Field>

                      <Field label="Printed token" htmlFor="punch-token">
                        <div className="flex gap-2">
                          <Input
                            id="punch-token"
                            placeholder="e.g. CAIRN-101"
                            value={rawToken}
                            onChange={(e) => setRawToken(e.target.value)}
                            required
                            className="flex-1 font-mono uppercase"
                          />
                          {demoToken && (
                            <Button
                              type="button"
                              variant="secondary"
                              onClick={() => setRawToken(demoToken)}
                            >
                              Scan token
                            </Button>
                          )}
                        </div>
                      </Field>

                      {err && <InlineError error={err} />}

                      {lastOutcome && (
                        <Callout
                          tone={
                            lastOutcome.status === 'accepted'
                              ? 'ok'
                              : lastOutcome.status === 'held'
                                ? 'warn'
                                : 'bad'
                          }
                          title={`Punch ${lastOutcome.status}`}
                        >
                          {lastOutcome.message}
                        </Callout>
                      )}

                      <div className="flex justify-end">
                        <Button type="submit" variant="primary" disabled={saving}>
                          {saving ? 'Punching…' : 'Submit punch'}
                        </Button>
                      </div>
                    </form>
                  </Card>
                </Section>

                <Section title="Team punch log">
                  <TableWrap>
                    <Table>
                      <thead>
                        <Tr>
                          <Th numeric>Min</Th>
                          <Th>Code</Th>
                          <Th numeric>Pts</Th>
                          <Th>Status</Th>
                        </Tr>
                      </thead>
                      <tbody>
                        {[...teamResult.punches].reverse().map((p) => (
                          <Tr key={p.punch.id}>
                            <Td numeric>+{p.minuteFromStart}m</Td>
                            <Td className="font-mono font-semibold">{p.control?.code ?? '?'}</Td>
                            <Td numeric>{p.scoredPoints}</Td>
                            <Td>
                              <Badge tone={p.status === 'accepted' ? 'ok' : p.status === 'held' ? 'warn' : 'bad'}>
                                {p.status}
                              </Badge>
                            </Td>
                          </Tr>
                        ))}
                      </tbody>
                    </Table>
                  </TableWrap>
                </Section>
              </div>
            </>
          );
        }}
      </DataState>
    </div>
  );
}
