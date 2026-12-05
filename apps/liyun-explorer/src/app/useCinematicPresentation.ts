import { useEffect, useState } from 'react';
import { useCinematic } from './stores/useCinematic';

/** Queue entries are committed before their visual pre-roll. This hook never writes a save. */
export function useCinematicPresentation(enabled: boolean, allowCheckInCinematics = true) {
  const first = useCinematic(state => state.queue[0] ?? null);
  const [readyId, setReadyId] = useState<number | null>(null);
  useEffect(() => {
    if (!first || !enabled) return;
    if (!allowCheckInCinematics && first.type !== 'finale') {
      useCinematic.getState().complete(first.id);
      return;
    }
    const remaining = first.availableAt - performance.now();
    if (remaining <= 0) { setReadyId(first.id); return; }
    const timer = setTimeout(() => setReadyId(first.id), remaining);
    return () => clearTimeout(timer);
  }, [first, enabled, allowCheckInCinematics]);
  // Keep an active performance mounted in a background tab so its cues are not replayed.
  return first?.id === readyId ? first : null;
}
