import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { HelpCircle } from 'lucide-react';
import { useApp } from '@x10/shared/runtime';
import { useAsync, usePolling } from '@x10/shared/lib';
import {
  Dialog,
  FilterSelect,
  IconButton,
  Kbd,
  Legend,
  LensBar,
  StageMessage,
  StagePage,
  TodayPanel,
  useHotkeys,
  useReducedMotion,
  useThemeColors,
  ViewAsSwitch,
  ViewToggle,
  supportsWebGL,
  type LegendItem,
  type LensOption,
} from '@x10/shared/ui';

import type { Schema } from '../model';
import { loadRogaineSnapshot } from '../domain/rogaine';
import { buildTodayItems, type MapLens, type MapRole, type RogaineTodayItem } from '../domain/today';
import { ControlInspector } from '../map/ControlInspector';
import { MapList } from '../map/MapList';
import { OrienteeringSvg } from '../map/OrienteeringSvg';
import { buildRogainePalette } from '../map/theme';

const OrienteeringCanvas = lazy(() => import('../map/OrienteeringCanvas'));

const LENSES: LensOption<MapLens>[] = [
  { value: 'points', label: 'Points', description: 'Control values, mandatory double rings, and bonus stars' },
  { value: 'visited', label: 'Visited', description: 'Number of teams that have punched each control' },
  { value: 'time', label: 'Time of visit', description: 'Minute stamps along the selected team’s route' },
  { value: 'heat', label: 'Route heat', description: 'All seven teams’ trajectories layered across the campus' },
  { value: 'flags', label: 'Flags', description: 'Pulsing dashed hops held above 3.2 m/s for organiser review' },
];

const ROLES: { value: MapRole; label: string }[] = [
  { value: 'organiser', label: 'Organiser' },
  { value: 'team', label: 'Team' },
];

export function HomePage() {
  const { store, me } = useApp<Schema>();
  const colors = useThemeColors();
  const palette = useMemo(() => buildRogainePalette(colors), [colors]);
  const reduced = useReducedMotion();

  const [view, setView] = useState<'stage' | 'list'>('stage');
  const [lens, setLens] = useState<MapLens>('points');
  const [role, setRole] = useState<MapRole>(me.isAdmin ? 'organiser' : 'team');
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [focusControlId, setFocusControlId] = useState<string | null>(null);
  const [sideOpen, setSideOpen] = useState(true);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  useEffect(() => {
    setRole(me.isAdmin ? 'organiser' : 'team');
  }, [me.isAdmin]);

  const loader = useCallback(() => loadRogaineSnapshot(store), [store]);
  const state = useAsync(loader, [loader]);
  usePolling(state.reload, 5000);

  const snapshot = state.data ?? null;

  const activeTeamId = useMemo(() => {
    if (!snapshot) return null;
    if (selectedTeamId && snapshot.teams.some((t) => t.id === selectedTeamId)) return selectedTeamId;
    const myTeam = snapshot.teams.find((t) => t.captainSub === me.sub);
    return myTeam?.id ?? snapshot.teams[0]?.id ?? null;
  }, [snapshot, selectedTeamId, me.sub]);

  const effectiveRole: MapRole = me.isAdmin ? role : 'team';

  const today = useMemo(
    () => (snapshot ? buildTodayItems(snapshot, effectiveRole, activeTeamId) : []),
    [snapshot, effectiveRole, activeTeamId],
  );

  const focusedControl = useMemo(
    () => (snapshot && focusControlId ? snapshot.controls.find((c) => c.id === focusControlId) ?? null : null),
    [snapshot, focusControlId],
  );

  const focusedHeldPunch = useMemo(
    () =>
      snapshot && focusControlId
        ? snapshot.heldPunches.find((h) => h.status === 'held' && h.control?.id === focusControlId) ?? null
        : null,
    [snapshot, focusControlId],
  );

  // Use SVG fallback when ?nowebgl is set (supportsWebGL() returns false for ?nowebgl)
  const useCanvas = supportsWebGL();

  const clearFocus = useCallback(() => setFocusControlId(null), []);

  useHotkeys({
    escape: () => {
      if (shortcutsOpen) setShortcutsOpen(false);
      else clearFocus();
    },
    'shift+?': () => setShortcutsOpen((o) => !o),
  });

  const legendItems = useMemo<LegendItem[]>(() => {
    switch (lens) {
      case 'flags':
        return [
          { label: 'Held hop (> 3.2 m/s)', color: palette.heldDash, shape: 'dot' },
          { label: 'Valid route leg', color: palette.magenta, shape: 'square' },
        ];
      case 'heat':
        return [
          { label: 'All team corridors', color: palette.magenta, shape: 'square' },
          { label: 'Head-torch cone', color: palette.warn, shape: 'dot' },
          { label: 'Ponds & paths', color: palette.pondStroke, shape: 'dot' },
        ];
      default:
        return [
          { label: 'Standard control', color: palette.magenta, shape: 'ring' },
          { label: 'Mandatory (double ring)', color: palette.magenta, shape: 'dot' },
          { label: 'Bonus (star)', color: palette.info, shape: 'dot' },
          { label: 'Held hop (dashed)', color: palette.heldDash, shape: 'square' },
        ];
    }
  }, [lens, palette]);

  const handleTodaySelect = (item: RogaineTodayItem) => {
    setLens(item.targetLens);
    if (item.focusTeamId) setSelectedTeamId(item.focusTeamId);
    if (item.focusControlId) setFocusControlId(item.focusControlId);
    if (view === 'list') setView('stage');
  };

  const activeTeamName = snapshot?.teams.find((t) => t.id === activeTeamId)?.name ?? 'Team';
  const heldCount = snapshot ? snapshot.heldPunches.filter((h) => h.status === 'held').length : 0;
  const metaText = snapshot
    ? `Min ${snapshot.elapsedMin}/${snapshot.hunt.durationMin} · ${snapshot.timeLeftMin} min left · ${snapshot.controls.length} controls · ${heldCount} held ${heldCount === 1 ? 'hop' : 'hops'}`
    : 'Unfolding orienteering sheet…';

  const stageNode =
    state.loading && !snapshot ? (
      <StageMessage title="Unfolding the map…">Generating contours, controls, and team trajectories.</StageMessage>
    ) : state.error ? (
      <StageMessage title="Unable to open Night Rogaine">{state.error.message}</StageMessage>
    ) : snapshot ? (
      <div className="relative h-full w-full">
        {useCanvas ? (
          <Suspense
            fallback={
              <OrienteeringSvg
                snapshot={snapshot}
                lens={lens}
                role={effectiveRole}
                activeTeamId={activeTeamId}
                focusControlId={focusControlId}
                label="Night Rogaine orienteering map (SVG)"
                onPickControl={setFocusControlId}
              />
            }
          >
            <OrienteeringCanvas
              snapshot={snapshot}
              lens={lens}
              role={effectiveRole}
              activeTeamId={activeTeamId}
              focusControlId={focusControlId}
              reduced={reduced}
              label="Night Rogaine dusk orienteering map with contours, controls, and head-torch route"
              onPickControl={setFocusControlId}
            />
          </Suspense>
        ) : (
          <OrienteeringSvg
            snapshot={snapshot}
            lens={lens}
            role={effectiveRole}
            activeTeamId={activeTeamId}
            focusControlId={focusControlId}
            label="Night Rogaine orienteering map (SVG fallback)"
            onPickControl={setFocusControlId}
          />
        )}

        {focusedControl && (
          <div className="pointer-events-none absolute left-4 top-28 z-20 md:left-6">
            <ControlInspector
              control={focusedControl}
              visits={snapshot.controlVisitCounts.get(focusedControl.id) ?? 0}
              heldPunch={focusedHeldPunch}
              onClose={clearFocus}
            />
          </div>
        )}
      </div>
    ) : null;

  return (
    <>
      <StagePage
        label="Dusk Orienteering Map"
        view={view}
        title="Solstice Campus Map"
        meta={metaText}
        background={palette.bgOuter}
        breadcrumb={[
          { label: 'Orienteering Map', onClick: clearFocus },
          {
            label: focusedControl
              ? `${focusedControl.code} · ${focusedControl.label}`
              : activeTeamName,
          },
        ]}
        topRight={
          <div className="flex items-center gap-1.5">
            {snapshot && view === 'stage' && (
              <div className="hidden md:block">
                <FilterSelect
                  label="Team route"
                  value={activeTeamId ?? ''}
                  onChange={setSelectedTeamId}
                  options={snapshot.teams.map((t) => ({ value: t.id, label: t.name }))}
                />
              </div>
            )}
            <IconButton
              label="Keyboard shortcuts"
              icon={<HelpCircle className="h-4 w-4" />}
              size="sm"
              onClick={() => setShortcutsOpen(true)}
            />
            <ViewToggle value={view} onChange={setView} stageLabel="Map" listLabel="List" glass={view === 'stage'} />
          </div>
        }
        lenses={<LensBar lenses={LENSES} value={lens} onChange={setLens} glass />}
        legend={<Legend title={LENSES.find((l) => l.value === lens)?.label ?? 'Key'} items={legendItems} collapsible />}
        bottomRight={
          me.isAdmin ? <ViewAsSwitch options={ROLES} value={role} onChange={setRole} glass /> : undefined
        }
        sideOpen={sideOpen}
        onSideOpenChange={setSideOpen}
        sideCount={today.length}
        side={
          <TodayPanel
            bare
            title="Today"
            items={today}
            activeId={today.find((t) => t.focusControlId && t.focusControlId === focusControlId)?.id ?? null}
            onSelect={(item) => handleTodaySelect(item as RogaineTodayItem)}
          />
        }
        stage={stageNode}
        list={
          snapshot ? (
            <MapList
              snapshot={snapshot}
              onSelectControl={(id) => {
                setFocusControlId(id);
                setView('stage');
              }}
            />
          ) : null
        }
      />

      <Dialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} title="Keyboard shortcuts">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          <dt>
            <Kbd>1</Kbd>–<Kbd>5</Kbd>
          </dt>
          <dd className="text-muted">Switch map lens</dd>
          <dt>
            <Kbd>V</Kbd>
          </dt>
          <dd className="text-muted">Switch View as (Organiser / Team fog-of-war)</dd>
          <dt>
            <Kbd>L</Kbd>
          </dt>
          <dd className="text-muted">Toggle Map / List view</dd>
          <dt>
            <Kbd>Esc</Kbd>
          </dt>
          <dd className="text-muted">Clear selected control or close dialog</dd>
          <dt>
            <Kbd>?</Kbd>
          </dt>
          <dd className="text-muted">Show or hide keyboard shortcuts</dd>
        </dl>
      </Dialog>
    </>
  );
}
