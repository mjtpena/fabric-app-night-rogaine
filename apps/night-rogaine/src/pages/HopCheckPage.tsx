import { useCallback, useState } from 'react';
import { useApp } from '@x10/shared/runtime';
import { useAsync, usePolling } from '@x10/shared/lib';
import {
  Badge,
  Button,
  Callout,
  Card,
  DataState,
  EmptyState,
  InlineError,
  Input,
  PageHeader,
  Section,
  Stat,
  StatStrip,
} from '@x10/shared/ui';

import type { RulingOutcome, Schema } from '../model';
import { ROGAINE_CONFIG } from '../domain/config';
import { loadRogaineSnapshot, submitRuling } from '../domain/rogaine';

export function HopCheckPage() {
  const { store, me } = useApp<Schema>();
  const loader = useCallback(() => loadRogaineSnapshot(store), [store]);
  const state = useAsync(loader, [loader]);
  usePolling(state.reload, 5000);

  const snapshot = state.data ?? null;
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const pending = snapshot?.heldPunches.filter((h) => h.status === 'held') ?? [];
  const ruled = snapshot?.heldPunches.filter((h) => h.status !== 'held') ?? [];

  const handleRule = async (punchId: string, outcome: RulingOutcome) => {
    if (!snapshot) return;
    setErr(null);
    setBusyId(punchId);
    try {
      await submitRuling(store, me, {
        huntId: snapshot.hunt.id,
        punchId,
        outcome,
        note: notes[punchId] ?? '',
      });
      await state.reload();
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : 'Unable to save ruling.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6">
      <PageHeader
        title="Hop Check"
        subtitle={`Implied straight-line speed checks above ${ROGAINE_CONFIG.MAX_SPEED_MS} m/s`}
      />

      {!me.isAdmin && (
        <Callout tone="info" title="Team view">
          Switch to the Organiser persona to accept or reject held punches.
        </Callout>
      )}

      {err && <InlineError error={err} />}

      <DataState state={state}>
        {(snap) => {
          if (!snap) return null;
          return (
            <>
              <StatStrip>
                <Stat label="Held punches" value={String(pending.length)} hint="Scoring 0 until accepted" />
                <Stat label="Speed ceiling" value={`${ROGAINE_CONFIG.MAX_SPEED_MS} m/s`} hint="11.5 km/h sustained straight-line" />
                <Stat label="Ruled hops" value={String(ruled.length)} hint="Immutable organiser audit log" />
              </StatStrip>

              <Section title="Held for organiser">
                {pending.length === 0 ? (
                  <EmptyState title="No held hops">Every suspicious hop has been ruled.</EmptyState>
                ) : (
                  <div className="space-y-4">
                    {pending.map((item) => (
                      <Card key={item.punch.id} data-testid={`hop-card-${item.punch.id}`}>
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-base font-semibold text-fg">
                                {item.team?.name} · {item.hopFromControl?.code ?? '?'} → {item.control?.code ?? '?'}
                              </h3>
                              <Badge tone="bad">Held (0 pts)</Badge>
                            </div>
                            <p className="mt-1 text-sm text-fg">{item.reason}</p>
                          </div>
                          <div className="text-right font-mono text-xs">
                            <div className="font-semibold text-fg">
                              0 → +{item.control?.points ?? 0} pts if accepted
                            </div>
                            <div className="text-muted">Minute +{item.minuteFromStart}m</div>
                          </div>
                        </div>

                        <div className="mt-3 grid grid-cols-2 gap-3 rounded-lg bg-surface-2 p-3 font-mono text-xs sm:grid-cols-4">
                          <div>
                            <div className="text-muted">Straight-line dist</div>
                            <div className="font-semibold text-fg">{item.hopDistanceM ?? 0} m</div>
                          </div>
                          <div>
                            <div className="text-muted">Elapsed time</div>
                            <div className="font-semibold text-fg">
                              {Math.round(((item.hopSeconds ?? 0) / 60) * 10) / 10} min ({item.hopSeconds ?? 0}s)
                            </div>
                          </div>
                          <div>
                            <div className="text-muted">Implied speed</div>
                            <div className="font-semibold text-bad">{item.impliedSpeedMs?.toFixed(2)} m/s</div>
                          </div>
                          <div>
                            <div className="text-muted">Ceiling</div>
                            <div className="font-semibold text-fg">{ROGAINE_CONFIG.MAX_SPEED_MS} m/s</div>
                          </div>
                        </div>

                        {me.isAdmin && (
                          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                            <Input
                              aria-label={`Ruling note for ${item.team?.name}`}
                              placeholder="Optional note (e.g. verified downhill path, split team suspected)…"
                              value={notes[item.punch.id] ?? ''}
                              onChange={(e) =>
                                setNotes((prev) => ({ ...prev, [item.punch.id]: e.target.value }))
                              }
                              className="flex-1"
                            />
                            <div className="flex items-center gap-2">
                              <Button
                                variant="primary"
                                disabled={busyId === item.punch.id}
                                onClick={() => handleRule(item.punch.id, 'accepted')}
                              >
                                Accept hop
                              </Button>
                              <Button
                                variant="danger"
                                disabled={busyId === item.punch.id}
                                onClick={() => handleRule(item.punch.id, 'rejected')}
                              >
                                Reject
                              </Button>
                            </div>
                          </div>
                        )}
                      </Card>
                    ))}
                  </div>
                )}
              </Section>

              {ruled.length > 0 && (
                <Section title="Completed rulings">
                  <div className="space-y-2.5">
                    {ruled.map((item) => (
                      <Card key={item.punch.id}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-fg">
                              {item.team?.name} · {item.control?.code}
                            </span>
                            <Badge tone={item.ruling?.outcome === 'accepted' ? 'ok' : 'bad'}>
                              {item.ruling?.outcome === 'accepted' ? 'Accepted' : 'Rejected'}
                            </Badge>
                          </div>
                          <span className="font-mono text-xs font-semibold text-fg">
                            Awarded {item.scoredPoints} pts
                          </span>
                        </div>
                        {item.ruling?.note && (
                          <p className="mt-1 text-xs text-muted">Note: {item.ruling.note}</p>
                        )}
                      </Card>
                    ))}
                  </div>
                </Section>
              )}
            </>
          );
        }}
      </DataState>
    </div>
  );
}
