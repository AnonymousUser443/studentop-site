import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { sandboxSteps } from './deck';
import type { createSandbox } from './sandbox-scene';

const posters = import.meta.glob<string>('./assets/sandbox-*.webp', { eager: true, import: 'default', query: '?url' });

export function SandboxSteps({ cue, onCue }: { cue: number; onCue?: (cue: number) => void }) {
  return (
    <>
      <p className="sandbox-detail" aria-live="polite">{sandboxSteps[cue].detail}</p>
      <ol className="sandbox-steps" aria-label="开发阶段">
        {sandboxSteps.map((step, index) => (
          <li key={step.label}>
            <button type="button" onClick={() => onCue?.(index)} aria-current={index === cue ? 'step' : undefined}
              tabIndex={onCue ? undefined : -1}>
              <span>{step.date}</span>{step.label}
            </button>
          </li>
        ))}
      </ol>
    </>
  );
}

export function DevelopmentSandbox({ cue, enabled, preview, reduced, active, frozen }: {
  cue: number;
  enabled: boolean;
  preview: boolean;
  reduced: boolean;
  active: boolean;
  frozen: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<ReturnType<typeof createSandbox> | null>(null);
  const latestCue = useRef(cue);
  const reducedMotion = useRef(reduced);
  const presentation = useRef({ active, frozen });
  const drag = useRef<{ pointer: number; x: number; y: number } | null>(null);
  const [ready, setReady] = useState(false);
  const [dragging, setDragging] = useState(false);
  const poster = posters[`./assets/sandbox-${cue + 1}.webp`];

  useEffect(() => {
    latestCue.current = cue;
    engine.current?.setCue(cue);
  }, [cue]);

  useEffect(() => {
    reducedMotion.current = reduced;
    engine.current?.setReducedMotion(reduced);
  }, [reduced]);

  useLayoutEffect(() => {
    presentation.current = { active, frozen };
    engine.current?.setPresentation(active, frozen);
  }, [active, frozen]);

  useEffect(() => {
    const target = canvas.current;
    if (!target || preview || !enabled) return;

    let stopped = false;
    let resize: ResizeObserver | undefined;
    const redraw = () => engine.current?.resize();
    const lostContext = (event: Event) => {
      event.preventDefault();
      engine.current?.setPresentation(false, true);
      setReady(false);
    };
    const restoredContext = () => {
      engine.current?.setCue(latestCue.current, false);
      engine.current?.setPresentation(presentation.current.active, presentation.current.frozen);
      redraw();
      setReady(true);
    };

    void import('./sandbox-scene').then(({ createSandbox }) => {
      if (stopped) return;
      engine.current = createSandbox(target, latestCue.current, reducedMotion.current);
      engine.current.setPresentation(presentation.current.active, presentation.current.frozen);
      resize = new ResizeObserver(redraw);
      resize.observe(target);
      window.addEventListener('resize', redraw);
      target.addEventListener('webglcontextlost', lostContext);
      target.addEventListener('webglcontextrestored', restoredContext);
      setReady(true);
    }).catch(() => {
      if (!stopped) setReady(false);
    });

    return () => {
      stopped = true;
      resize?.disconnect();
      window.removeEventListener('resize', redraw);
      target.removeEventListener('webglcontextlost', lostContext);
      target.removeEventListener('webglcontextrestored', restoredContext);
      engine.current?.dispose();
      engine.current = null;
    };
  }, [enabled, preview]);

  function startDrag(event: PointerEvent<HTMLCanvasElement>) {
    if (event.button !== 0 || !ready) return;
    drag.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY };
    engine.current?.setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  }

  function moveDrag(event: PointerEvent<HTMLCanvasElement>) {
    const from = drag.current;
    if (from?.pointer !== event.pointerId) return;
    engine.current?.orbit(event.clientX - from.x, event.clientY - from.y);
    drag.current = { pointer: from.pointer, x: event.clientX, y: event.clientY };
  }

  function endDrag() {
    if (!drag.current) return;
    drag.current = null;
    engine.current?.setDragging(false);
    setDragging(false);
  }

  return (
    <div className="sandbox-model" data-webgl={ready ? 'ready' : 'poster'}>
      <div className="sandbox-viewport" role="img" aria-label={`开发过程沙盘，当前阶段为${sandboxSteps[cue].label}`}>
        {poster && <img className="sandbox-poster" src={poster} alt="" draggable="false" />}
        {!preview && <canvas ref={canvas} className="sandbox-drag" aria-hidden="true" data-dragging={dragging}
          onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}
          onLostPointerCapture={endDrag} />}
      </div>
      {ready && <div className="sandbox-view-tools">
        <span>{reduced ? '拖动沙盘可旋转' : '自动漫游 · 拖动可接管'}</span>
        <button type="button" onClick={() => engine.current?.reset()}>复位视角</button>
      </div>}
    </div>
  );
}
