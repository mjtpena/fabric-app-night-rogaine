import { Callout, PageHeader, Section, Table, TableWrap, Td, Th, Tr } from '@x10/shared/ui';

import { ROGAINE_CONFIG } from '../domain/config';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6">
      <PageHeader
        title="About Night Rogaine"
        subtitle="Dusk campus orienteering scavenger hunt · Day 7.6"
      />

      <Section title="Why Night Rogaine exists">
        <p className="text-sm leading-relaxed text-fg">
          Campus scavenger hunts on paper break down when photo proof is ambiguous, two teams claim checkpoints at
          opposite ends of the grounds four minutes apart, and finishers argue over late penalties. Night Rogaine gives
          every control a SHA-256 hashed printed token, enforces the one-visit rule and time window automatically,
          holds physically implausible hops for an organiser, and includes a live orienteering route planner.
        </p>
      </Section>

      <Section title="Rules & thresholds (config.ts)">
        <TableWrap>
          <Table>
            <thead>
              <Tr>
                <Th>Constant</Th>
                <Th numeric>Value</Th>
                <Th>Rule</Th>
              </Tr>
            </thead>
            <tbody>
              <Tr>
                <Td className="font-mono text-xs">MAX_SPEED_MS</Td>
                <Td numeric>{ROGAINE_CONFIG.MAX_SPEED_MS} m/s</Td>
                <Td className="text-muted">Hops above 3.2 m/s straight-line are held (0 pts) until organiser rules</Td>
              </Tr>
              <Tr>
                <Td className="font-mono text-xs">GRACE_MIN</Td>
                <Td numeric>{ROGAINE_CONFIG.GRACE_MIN} min</Td>
                <Td className="text-muted">Standard IRF/IOF rogaine rule: &gt; 30 min overtime disqualifies from ranking</Td>
              </Tr>
              <Tr>
                <Td className="font-mono text-xs">MIN_CONTROL_SPACING_M</Td>
                <Td numeric>{ROGAINE_CONFIG.MIN_CONTROL_SPACING_M} m</Td>
                <Td className="text-muted">Minimum separation between controls inside the campus ground</Td>
              </Tr>
              <Tr>
                <Td className="font-mono text-xs">DEFAULT_SPEED_MS</Td>
                <Td numeric>{ROGAINE_CONFIG.DEFAULT_SPEED_MS} m/s</Td>
                <Td className="text-muted">Default declared team pace for the greedy + 2-opt route planner</Td>
              </Tr>
            </tbody>
          </Table>
        </TableWrap>
      </Section>

      <Callout tone="info" title="Process support notice">
        Night Rogaine follows International Rogaining Federation (IRF) overtime and mandatory-control conventions. It
        supports event scoring and route planning; it is not outdoor safety, medical, or compliance advice.
      </Callout>
    </div>
  );
}
