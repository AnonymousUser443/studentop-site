import { useEffect } from 'react';
import { create } from 'zustand';
import { watchFrameBudget, type FrameBudget } from './frameBudget';
import { useSettings } from './stores/useSettings';

/** Session-local state; never belongs to the settings or exploration snapshot. */
export const useFrameBudget = create<FrameBudget>(() => 'full');

export function useFrameBudgetGovernor(active: boolean) {
  const enabled = useSettings(s => s.settings.autoDegrade);
  useEffect(() => {
    if (!active || !enabled) return;
    let pageHidden = false;
    const visible = () => !document.hidden && !pageHidden;
    const monitor = watchFrameBudget({
      request: callback => requestAnimationFrame(callback),
      cancel: id => cancelAnimationFrame(id),
      visible,
    }, budget => useFrameBudget.setState(budget, true));
    const onVisibility = () => { if (visible()) monitor.resume(); else monitor.stop(); };
    const hide = () => { pageHidden = true; monitor.stop(); };
    const show = () => { pageHidden = false; onVisibility(); };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', hide);
    window.addEventListener('pageshow', show);
    return () => {
      monitor.dispose();
      useFrameBudget.setState('full', true);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', hide);
      window.removeEventListener('pageshow', show);
    };
  }, [active, enabled]);
}
