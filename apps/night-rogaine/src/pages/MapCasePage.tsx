import { useCallback, useMemo, useState } from 'react';
import { useApp } from '@x10/shared/runtime';
import { useAsync, usePolling } from '@x10/shared/lib';
import {
  Badge,
  Card,
  DataState,
  Field,
  FilterSelect,
  PageHeader,
  Section,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import type { Schema } from '../model';
import { loadRogaineSnapshot } from '../domain/rogaine';
import { distanceM, planRoute } from '../domain/rules';

export function MapCasePage() {
  const { store, me } = useApp<Schema>();
  const loader = useCallback(() => loadRogaineSnapshot(store), [store]);
  const state = useAsync(loader, [loader]);
  usePolling(state.reload, 5000);

  const snapshot = state.data ?? null;
  const [teamId, setTeamId] = useState<string>('');
  const [paceMs, setPaceMs] = useState<number>(1.6);

  const teamResult = useMemo(() => {
    if (!snapshot) return null;
    if (teamId) {
      const found = snapshot.teamResults.find((t) => t.team.id === teamId);
      if (found) return found;
    }
    return (
      snapshot.teamResults.find((t) => t.team.captainSub === me.sub) ??
      snapshot.teamResults[0] ??
      null
    );
  }, [snapshot, teamId, me.sub]);

  const plan = useMemo(() => {
    if (!snapshot || !teamResult) return null;
    const unvisited = snapshot.controls.filter(
      (c) => !teamResult.acceptedControlIds.includes(c.id),
    );
    return planRoute(
      teamResult.lastPosition.xM,
      teamResult.lastPosition.yM,
      snapshot.timeLeftMin * 60,
      paceMs,
      unvisited,
    );
  }, [snapshot, teamResult, paceMs]);

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6">
      <PageHeader
        title="Map Case"
        subtitle="Greedy-insertion + 2-opt orienteering route planner with what-if pace slider"
        actions={
          snapshot ? (
            <FilterSelect
              label="Team"
              value={teamResult?.team.id ?? ''}
              onChange={setTeamId}
              options={snapshot.teams.map((t) => ({ value: t.id, label: t.name }))}
            />
          ) : undefined
        }
      />

      <DataState state={state}>
        {(snap) => {
          if (!snap || !teamResult || !plan) return null;
          let prevX = teamResult.lastPosition.xM;
          let prevY = teamResult.lastPosition.yM;
          let cumSec = 0;

          return (
            <>
              <Card>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <Field label={`What-if pace: ${paceMs.toFixed(2)} m/s (${(paceMs * 3.6).toFixed(1)} km/h)`} htmlFor="pace-slider">
                    <input
                      id="pace-slider"
                      type="range"
                      min={1.0}
                      max={2.8}
                      step={0.1}
                      value={paceMs}
                      onChange={(e) => setPaceMs(Number(e.target.value))}
                      className="w-full max-w-sm accent-[var(--accent-9)]"
                    />
                  </Field>
                  <div className="font-mono text-xs text-muted">
                    Start pos: ({teamResult.lastPosition.xM}E, {teamResult.lastPosition.yM}N) · Budget {snap.timeLeftMin} min
                  </div>
                </div>
              </Card>

              <StatStrip>
                <Stat label="Suggested controls" value={String(plan.controls.length)} hint="Never exceeds time left" />
                <Stat label="Expected gain" value={`+${plan.expectedPoints} pts`} hint={`Projected ${teamResult.finalScore + plan.expectedPoints} total`} />
                <Stat label="Total distance" value={`${plan.totalDistanceM} m`} hint={`At ${paceMs.toFixed(1)} m/s`} />
                <Stat
                  label="Estimated time"
                  value={`${Math.round(plan.estimatedSec / 60)} min`}
                  hint={`Budget ${snap.timeLeftMin} min`}
                />
              </StatStrip>

              <Section title="Recommended leg sequence">
                <TableWrap>
                  <Table>
                    <thead>
                      <Tr>
                        <Th numeric>Leg</Th>
                        <Th>Control</Th>
                        <Th>Kind</Th>
                        <Th numeric>Leg dist</Th>
                        <Th numeric>ETA</Th>
                        <Th numeric>Points</Th>
                      </Tr>
                    </thead>
                    <tbody>
                      {plan.controls.map((c, idx) => {
                        const legM = Math.round(distanceM(prevX, prevY, c.xM, c.yM));
                        cumSec += Math.round(legM / paceMs);
                        prevX = c.xM;
                        prevY = c.yM;
                        return (
                          <Tr key={c.id}>
                            <Td numeric>#{idx + 1}</Td>
                            <Td className="font-medium text-fg">
                              <span className="font-mono font-semibold">{c.code}</span> · {c.label}
                            </Td>
                            <Td>
                              <Badge tone={c.kind === 'mandatory' ? 'bad' : c.kind === 'bonus' ? 'info' : 'neutral'}>
                                {c.kind}
                              </Badge>
                            </Td>
                            <Td numeric>{legM} m</Td>
                            <Td numeric>+{Math.round(cumSec / 60)}m</Td>
                            <Td numeric className="font-semibold">
                              +{c.points}
                            </Td>
                          </Tr>
                        );
                      })}
                    </tbody>
                  </Table>
                </TableWrap>
              </Section>
            </>
          );
        }}
      </DataState>
    </div>
  );
}
