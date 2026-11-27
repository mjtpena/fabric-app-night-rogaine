import { useCallback, useMemo } from 'react';
import { useApp } from '@x10/shared/runtime';
import { useAsync, usePolling } from '@x10/shared/lib';
import { SimpleBarChart } from '@x10/shared/charts';
import {
  Badge,
  DataState,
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

export function FinishChutePage() {
  const { store } = useApp<Schema>();
  const loader = useCallback(() => loadRogaineSnapshot(store), [store]);
  const state = useAsync(loader, [loader]);
  usePolling(state.reload, 5000);

  const snapshot = state.data ?? null;

  const chartData = useMemo(
    () =>
      snapshot?.teamResults.map((t) => ({
        team: t.team.name,
        score: t.finalScore,
      })) ?? [],
    [snapshot],
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6">
      <PageHeader
        title="Finish Chute"
        subtitle="Live standings, overtime deductions (10 pts/min), mandatory checks, and tie-breaks"
      />

      <DataState state={state}>
        {(snap) => {
          if (!snap) return null;
          const leader = snap.teamResults.find((t) => t.rankingStatus === 'ranked');
          return (
            <>
              <StatStrip>
                <Stat
                  label="Current leader"
                  value={leader ? leader.team.name : 'Pending mandatory'}
                  hint={leader ? `${leader.finalScore} pts` : 'No team has both M1 & M2 yet'}
                />
                <Stat
                  label="Time left"
                  value={`${snap.timeLeftMin} min`}
                  hint={`Grace limit +30 min`}
                />
                <Stat
                  label="Late penalty"
                  value={`${snap.hunt.penaltyPerMin} pts/min`}
                  hint="> 30 min late = disqualified"
                />
                <Stat
                  label="Held punches"
                  value={String(snap.heldPunches.filter((h) => h.status === 'held').length)}
                  hint="0 pts until organiser accepts"
                />
              </StatStrip>

              <Section title="Scoreboard comparison">
                <SimpleBarChart
                  title="Net team score (after overtime penalties)"
                  summary={`Net rogaine scores across ${snap.teamResults.length} teams`}
                  height={220}
                  data={chartData}
                  xKey="team"
                  series={[{ key: 'score', label: 'Net score' }]}
                />
              </Section>

              <Section title="Team results">
                <TableWrap>
                  <Table>
                    <thead>
                      <Tr>
                        <Th numeric>Rank</Th>
                        <Th>Team</Th>
                        <Th numeric>Controls</Th>
                        <Th numeric>Raw pts</Th>
                        <Th numeric>Late</Th>
                        <Th numeric>Net score</Th>
                        <Th>Standing</Th>
                      </Tr>
                    </thead>
                    <tbody>
                      {snap.teamResults.map((t) => (
                        <Tr key={t.team.id}>
                          <Td numeric className="font-semibold">
                            {t.rank != null ? `#${t.rank}` : '—'}
                          </Td>
                          <Td className="font-medium text-fg">
                            {t.team.name}
                            <div className="text-xs text-muted">{t.team.captainName}</div>
                          </Td>
                          <Td numeric>{t.acceptedControlIds.length}</Td>
                          <Td numeric>{t.rawPoints}</Td>
                          <Td numeric>
                            {t.minutesLate > 0 ? `-${t.overtimePenalty} (${t.minutesLate}m)` : 'On time'}
                          </Td>
                          <Td numeric className="font-semibold text-fg">
                            {t.finalScore}
                          </Td>
                          <Td>
                            <div className="flex flex-wrap gap-1.5">
                              {t.rankingStatus === 'ranked' && <Badge tone="ok">Ranked</Badge>}
                              {t.rankingStatus === 'unranked' && (
                                <Badge tone="warn">Unranked (missing {t.missingMandatoryCodes.join(', ')})</Badge>
                              )}
                              {t.rankingStatus === 'disqualified' && <Badge tone="bad">Disqualified (&gt;30m late)</Badge>}
                              {t.heldCount > 0 && <Badge tone="warn">{t.heldCount} held</Badge>}
                            </div>
                          </Td>
                        </Tr>
                      ))}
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
