import { useEffect, useRef, useState } from 'react';
import { ControlDialog, Pager, useDeckKeys } from './controls';
import type { Panel } from './controls';
import { cueCount, sceneCues, slides } from './deck';
import { openProjectionChannel } from './presentation-sync';
import type { ProjectionCommand, ProjectionMessage, ProjectionState } from './presentation-sync';
import { Stage } from './Stage';

function formatElapsed(milliseconds: number) {
  const seconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

function Timer() {
  const [clock, setClock] = useState<{ accumulated: number; startedAt: number | null }>({ accumulated: 0, startedAt: null });
  const [now, setNow] = useState(() => performance.now());
  const running = clock.startedAt !== null;
  const elapsed = clock.accumulated + (clock.startedAt === null ? 0 : Math.max(0, now - clock.startedAt));

  useEffect(() => {
    if (!running) return;
    const interval = window.setInterval(() => setNow(performance.now()), 200);
    return () => window.clearInterval(interval);
  }, [running]);

  function toggle() {
    const time = performance.now();
    setNow(time);
    setClock(({ accumulated, startedAt }) => startedAt === null
      ? { accumulated, startedAt: time }
      : { accumulated: accumulated + time - startedAt, startedAt: null });
  }

  return (
    <section className="presenter-timer" aria-labelledby="timer-label">
      <h2 id="timer-label">答辩计时</h2>
      <output role="timer" aria-labelledby="timer-label">{formatElapsed(elapsed)}</output>
      <div className="presenter-actions">
        <button className="control-button" type="button" onClick={toggle}>{running ? '暂停' : elapsed > 0 ? '继续' : '开始'}</button>
        <button className="control-button" type="button" disabled={!running && elapsed === 0}
          onClick={() => setClock({ accumulated: 0, startedAt: null })}>归零</button>
      </div>
    </section>
  );
}

export function Presenter({ session }: { session: string }) {
  const channel = useRef<BroadcastChannel | null>(null);
  const [projection, setProjection] = useState<ProjectionState | null>(null);
  const [connection, setConnection] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');
  const [panel, setPanel] = useState<Panel | null>(null);
  const connected = connection === 'connected';

  useEffect(() => {
    document.title = '演讲者视图 · 理韵寻踪';
    if (!session || typeof BroadcastChannel === 'undefined') {
      setConnection('disconnected');
      return;
    }

    const bus = openProjectionChannel(session);
    channel.current = bus;
    let lastUpdate = performance.now();
    bus.onmessage = ({ data }: MessageEvent<ProjectionMessage>) => {
      if (data?.type !== 'state' || !data.state) return;
      const { index, cue, blackout } = data.state;
      if (!Number.isInteger(index) || !slides[index] || typeof blackout !== 'boolean') return;
      if (!Number.isInteger(cue) || cue < 0 || cue >= cueCount(index)) return;
      lastUpdate = performance.now();
      setProjection((previous) => previous?.index === index && previous.cue === cue && previous.blackout === blackout ? previous : data.state);
      setConnection('connected');
    };

    const connect = () => bus.postMessage({ type: 'connect' } satisfies ProjectionCommand);
    connect();
    const heartbeat = window.setInterval(() => {
      if (performance.now() - lastUpdate < 4500) return;
      setConnection('disconnected');
      connect();
    }, 1000);
    return () => {
      window.clearInterval(heartbeat);
      bus.close();
      channel.current = null;
    };
  }, [session]);

  function send(command: ProjectionCommand) {
    if (connected) channel.current?.postMessage(command);
  }

  const goTo = (index: number) => send({ type: 'go', index });
  const step = (offset: -1 | 1) => send({ type: 'step', offset });
  const toggleBlackout = () => send({ type: 'blackout' });
  const toggleVideo = () => send({ type: 'video' });
  const currentIndex = projection?.index ?? 0;
  const current = slides[currentIndex];
  const finale = current.layout === 'finale' && !projection?.blackout;
  useDeckKeys({ goTo, step, toggleBlackout, toggleVideo: finale ? toggleVideo : undefined, showPanel: setPanel, suspended: panel !== null });
  const next = slides[currentIndex + 1];
  const cue = projection?.cue ?? 0;
  const cues = sceneCues(currentIndex);
  const nextCue = cue + 1 < cues.length ? cue + 1 : null;

  return (
    <main className="presenter-shell">
      <div className="presenter-layout">
        <header className="presenter-header">
          <h1>演讲者视图</h1>
          <p className="connection-state" data-connected={connected} role="status">
            {connected ? projection?.blackout ? '已连接 · 投影黑屏' : '已连接放映窗口' : connection === 'connecting' ? '正在连接放映窗口' : '放映窗口未连接'}
          </p>
        </header>
        {connection === 'disconnected' && <p className="connection-hint">从放映窗口按 P 可重新打开演讲者视图。</p>}
        {projection && (
          <div className="presenter-previews">
            <section aria-labelledby="presenter-current">
              <h2 id="presenter-current">当前页 <span>{current.title}</span></h2>
              <div className="presenter-preview"><Stage index={currentIndex} cue={cue} preview /></div>
            </section>
            <section aria-labelledby="presenter-next">
              <h2 id="presenter-next">{nextCue === null ? '下一页' : '下一步'} <span>{nextCue === null ? next?.title : cues[nextCue].label}</span></h2>
              <div className="presenter-preview">
                {nextCue !== null ? <Stage index={currentIndex} cue={nextCue} preview />
                  : next ? <Stage index={currentIndex + 1} preview /> : <p>已到放映末尾</p>}
              </div>
            </section>
          </div>
        )}
        <nav className="presenter-toolbar" aria-label="放映遥控">
          <Pager index={currentIndex} cue={cue} step={step} chooseSlide={() => setPanel('slides')} disabled={!connected} />
          <button type="button" onClick={toggleBlackout} disabled={!connected} aria-pressed={projection?.blackout ?? false}>
            {projection?.blackout ? '恢复放映' : '黑屏'}
          </button>
          {finale && <button type="button" onClick={toggleVideo} disabled={!connected}>播放／暂停终章</button>}
          <button type="button" aria-label="放映快捷键" onClick={() => setPanel('help')}>?</button>
        </nav>
        <div className="presenter-details">
          <section className="presenter-notes" aria-labelledby="notes-label">
            <h2 id="notes-label">本页讲稿</h2>
            <p>{projection ? current.notes ?? '本页暂无讲稿备注' : '连接后显示本页讲稿备注'}</p>
            {cues.length > 0 && (
              <div className="presenter-actions presenter-cues" aria-label="本页展示步骤">
                {cues.map((step, index) => (
                  <button key={step.label} className="control-button" type="button" disabled={!connected}
                    aria-current={index === cue ? 'step' : undefined} onClick={() => send({ type: 'cue', cue: index })}>{step.label}</button>
                ))}
              </div>
            )}
          </section>
          <Timer />
        </div>
        {panel && <ControlDialog panel={panel} index={currentIndex} goTo={goTo} onClose={() => setPanel(null)} disabled={!connected} />}
      </div>
    </main>
  );
}
