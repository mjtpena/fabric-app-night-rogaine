import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { Badge, FloatingPanel, IconButton } from '@x10/shared/ui';

import type { Control } from '../model';
import type { EvaluatedPunch } from '../domain/rules';

export interface ControlInspectorProps {
  control: Control;
  visits: number;
  heldPunch: EvaluatedPunch | null;
  onClose(): void;
}

export function ControlInspector({ control, visits, heldPunch, onClose }: ControlInspectorProps) {
  return (
    <FloatingPanel
      className="pointer-events-auto w-[290px] max-w-[calc(100vw-2rem)] p-3.5"
      data-testid="control-inspector"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-fg">
              {control.code} · {control.label}
            </h2>
          </div>
          <div className="mt-1 flex flex-wrap gap-1.5">
            <Badge tone={control.kind === 'mandatory' ? 'bad' : control.kind === 'bonus' ? 'info' : 'neutral'}>
              {control.kind}
            </Badge>
            <Badge tone="ok">{control.points} pts</Badge>
            {heldPunch && <Badge tone="warn">Hop held</Badge>}
          </div>
        </div>
        <IconButton label="Close control inspector" icon={<X className="h-3.5 w-3.5" />} size="sm" onClick={onClose} />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 border-y border-line py-2 font-mono text-xs">
        <div>
          <div className="text-muted">Grid (m)</div>
          <div className="font-semibold text-fg">
            {control.xM}E · {control.yM}N
          </div>
        </div>
        <div>
          <div className="text-muted">Teams visited</div>
          <div className="font-semibold text-fg">{visits}</div>
        </div>
      </div>

      {heldPunch && (
        <p className="mt-2 text-xs text-bad">
          Held hop: {heldPunch.team?.name} ({heldPunch.impliedSpeedMs?.toFixed(2)} m/s over {heldPunch.hopDistanceM} m).
        </p>
      )}

      <div className="mt-2.5 flex items-center justify-between text-xs">
        <Link to="/punch" className="font-medium text-accent-11 hover:underline">
          Punch card →
        </Link>
        {heldPunch ? (
          <Link to="/hops" className="font-medium text-accent-11 hover:underline">
            Hop check →
          </Link>
        ) : (
          <Link to="/planner" className="font-medium text-accent-11 hover:underline">
            Route planner →
          </Link>
        )}
      </div>
    </FloatingPanel>
  );
}
