import { useState } from 'react';
import { Badge, SegmentedControl, Table, TableWrap, Td, Th, Tr } from '@x10/shared/ui';

import type { RogaineSnapshot } from '../domain/rogaine';

export interface MapListProps {
  snapshot: RogaineSnapshot;
  onSelectControl(controlId: string): void;
}

export function MapList({ snapshot, onSelectControl }: MapListProps) {
  const [tab, setTab] = useState<'controls' | 'punches'>('controls');

  return (
    <div className="mx-auto max-w-6xl space-y-4 px-4 py-6">
      <SegmentedControl
        label="List section"
        value={tab}
        onChange={(v) => setTab(v as 'controls' | 'punches')}
        options={[
          { value: 'controls', label: `Controls (${snapshot.controls.length})` },
          { value: 'punches', label: `Punch log (${snapshot.evaluatedPunches.length})` },
        ]}
      />

      {tab === 'controls' ? (
        <TableWrap>
          <Table>
            <thead>
              <Tr>
                <Th>Code</Th>
                <Th>Checkpoint</Th>
                <Th>Kind</Th>
                <Th numeric>Points</Th>
                <Th numeric>Grid (m)</Th>
                <Th numeric>Visits</Th>
              </Tr>
            </thead>
            <tbody>
              {snapshot.controls.map((c) => (
                <Tr
                  key={c.id}
                  className="cursor-pointer hover:bg-surface-2"
                  onClick={() => onSelectControl(c.id)}
                >
                  <Td className="font-mono font-semibold text-fg">{c.code}</Td>
                  <Td className="text-fg">{c.label}</Td>
                  <Td>
                    <Badge tone={c.kind === 'mandatory' ? 'bad' : c.kind === 'bonus' ? 'info' : 'neutral'}>
                      {c.kind}
                    </Badge>
                  </Td>
                  <Td numeric className="font-semibold">
                    {c.points}
                  </Td>
                  <Td numeric>
                    {c.xM}, {c.yM}
                  </Td>
                  <Td numeric>{snapshot.controlVisitCounts.get(c.id) ?? 0}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </TableWrap>
      ) : (
        <TableWrap>
          <Table>
            <thead>
              <Tr>
                <Th numeric>Min</Th>
                <Th>Team</Th>
                <Th>Control</Th>
                <Th numeric>Hop pace</Th>
                <Th>Status</Th>
                <Th>Note</Th>
              </Tr>
            </thead>
            <tbody>
              {snapshot.evaluatedPunches.map((ev) => (
                <Tr key={ev.punch.id}>
                  <Td numeric>+{ev.minuteFromStart}m</Td>
                  <Td className="font-medium text-fg">{ev.team?.name ?? '—'}</Td>
                  <Td className="font-mono">{ev.control?.code ?? '?'}</Td>
                  <Td numeric>{ev.impliedSpeedMs != null ? `${ev.impliedSpeedMs.toFixed(2)} m/s` : '—'}</Td>
                  <Td>
                    <Badge tone={ev.status === 'accepted' ? 'ok' : ev.status === 'held' ? 'warn' : 'bad'}>
                      {ev.status}
                    </Badge>
                  </Td>
                  <Td className="text-xs text-muted">{ev.reason ?? 'Valid punch'}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </TableWrap>
      )}
    </div>
  );
}
