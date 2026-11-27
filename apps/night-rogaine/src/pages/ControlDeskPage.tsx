import { useCallback, useState, type FormEvent } from 'react';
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
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import type { ControlKind, Schema } from '../model';
import { createControl, loadRogaineSnapshot } from '../domain/rogaine';
import { SEED_TOKEN_BY_CODE } from '../seed';

export function ControlDeskPage() {
  const { store, me } = useApp<Schema>();
  const loader = useCallback(() => loadRogaineSnapshot(store), [store]);
  const state = useAsync(loader, [loader]);
  usePolling(state.reload, 5000);

  const snapshot = state.data ?? null;

  const [code, setCode] = useState('C14');
  const [label, setLabel] = useState('West Ridge Cairn');
  const [xM, setXM] = useState('340');
  const [yM, setYM] = useState('310');
  const [points, setPoints] = useState('40');
  const [kind, setKind] = useState<ControlKind>('standard');
  const [rawToken, setRawToken] = useState('RIDGE-414');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!snapshot) return;
    setErr(null);
    setOkMsg(null);
    setSaving(true);
    try {
      const created = await createControl(store, me, {
        huntId: snapshot.hunt.id,
        code,
        label,
        xM: Number(xM),
        yM: Number(yM),
        points: Number(points),
        kind,
        rawToken,
      });
      await state.reload();
      setOkMsg(`Placed control ${created.code} (${created.label}) at (${created.xM}, ${created.yM}).`);
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : 'Unable to place control.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6">
      <PageHeader
        title="Control Desk"
        subtitle="Place checkpoints (≥ 40 m spacing inside 1200 × 900 m) and print token cards"
      />

      <DataState state={state}>
        {(snap) => {
          if (!snap) return null;
          return (
            <>
              {me.isAdmin ? (
                <Section title="Place new control">
                  <Card>
                    <form onSubmit={handleCreate} className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-3">
                        <Field label="Code" htmlFor="ctrl-code">
                          <Input id="ctrl-code" value={code} onChange={(e) => setCode(e.target.value)} required />
                        </Field>
                        <Field label="Label" htmlFor="ctrl-label">
                          <Input id="ctrl-label" value={label} onChange={(e) => setLabel(e.target.value)} required />
                        </Field>
                        <Field label="Kind" htmlFor="ctrl-kind">
                          <Select id="ctrl-kind" value={kind} onChange={(e) => setKind(e.target.value as ControlKind)}>
                            <option value="standard">Standard</option>
                            <option value="mandatory">Mandatory (double ring)</option>
                            <option value="bonus">Bonus (star)</option>
                          </Select>
                        </Field>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-4">
                        <Field label="East X (m)" htmlFor="ctrl-x">
                          <Input id="ctrl-x" type="number" min={0} max={snap.hunt.widthM} value={xM} onChange={(e) => setXM(e.target.value)} required />
                        </Field>
                        <Field label="North Y (m)" htmlFor="ctrl-y">
                          <Input id="ctrl-y" type="number" min={0} max={snap.hunt.heightM} value={yM} onChange={(e) => setYM(e.target.value)} required />
                        </Field>
                        <Field label="Points" htmlFor="ctrl-pts">
                          <Input id="ctrl-pts" type="number" min={10} max={200} step={10} value={points} onChange={(e) => setPoints(e.target.value)} required />
                        </Field>
                        <Field label="Printed token" htmlFor="ctrl-tok">
                          <Input id="ctrl-tok" value={rawToken} onChange={(e) => setRawToken(e.target.value)} required className="font-mono uppercase" />
                        </Field>
                      </div>

                      {err && <InlineError error={err} />}
                      {okMsg && (
                        <Callout tone="ok" title="Control placed">
                          {okMsg}
                        </Callout>
                      )}

                      <div className="flex justify-end">
                        <Button type="submit" variant="primary" disabled={saving}>
                          {saving ? 'Placing…' : 'Place control'}
                        </Button>
                      </div>
                    </form>
                  </Card>
                </Section>
              ) : (
                <Callout tone="info" title="Organiser tool">
                  Switch to the Organiser persona to place new checkpoints or print master tokens.
                </Callout>
              )}

              <Section title={`Course controls & token cards (${snap.controls.length})`}>
                <TableWrap>
                  <Table>
                    <thead>
                      <Tr>
                        <Th>Code</Th>
                        <Th>Label</Th>
                        <Th>Kind</Th>
                        <Th numeric>Points</Th>
                        <Th numeric>Grid (m)</Th>
                        <Th>Printed token / hash</Th>
                      </Tr>
                    </thead>
                    <tbody>
                      {snap.controls.map((c) => (
                        <Tr key={c.id}>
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
                          <Td className="font-mono text-xs text-muted">
                            {me.isAdmin && SEED_TOKEN_BY_CODE[c.code]
                              ? SEED_TOKEN_BY_CODE[c.code]
                              : `${c.tokenHash.slice(0, 12)}…`}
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
