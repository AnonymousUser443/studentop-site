import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import './launch.css';

type Progress = { loaded: number; total: number };
type WorkerUpdate = ({ type: 'progress' } & Progress) | { type: 'ready'; total: number; reused: boolean } | { type: 'error'; message: string };

async function controllingWorker() {
  const workers = navigator.serviceWorker;
  if (!workers) throw new Error('此浏览器无法使用演示缓存。请在受支持的浏览器中打开 HTTPS 版本。');
  await workers.register(new URL('./deck-cache.js', location.href), { updateViaCache: 'none' });
  if (workers.controller) return workers.controller;
  return new Promise<ServiceWorker>((resolve, reject) => {
    const finish = () => {
      if (!workers.controller) return;
      clearTimeout(timeout);
      workers.removeEventListener('controllerchange', finish);
      resolve(workers.controller);
    };
    const timeout = window.setTimeout(() => {
      workers.removeEventListener('controllerchange', finish);
      reject(new Error('演示缓存启动超时，请重试。'));
    }, 15_000);
    workers.addEventListener('controllerchange', finish);
    finish();
  });
}

async function prepare(manifest: string, onProgress: (progress: Progress) => void) {
  const version = /^assets\/deck-([a-f0-9]{24})\.json$/.exec(manifest)?.[1];
  if (!version) throw new Error('无法识别本次放映的版本。');
  const worker = await controllingWorker();
  const result = await new Promise<{ total: number; reused: boolean }>((resolve, reject) => {
    const channel = new MessageChannel();
    const timeout = window.setTimeout(() => {
      channel.port1.close();
      reject(new Error('资源准备超时，请重试。'));
    }, 600_000);
    channel.port1.onmessage = ({ data }: MessageEvent<WorkerUpdate>) => {
      if (data.type === 'progress') {
        onProgress(data);
        return;
      }
      clearTimeout(timeout);
      channel.port1.close();
      if (data.type === 'error') reject(new Error(data.message));
      else resolve(data);
    };
    worker.postMessage({ type: 'prepare', version }, [channel.port2]);
  });
  onProgress({ loaded: result.total, total: result.total });
  const response = await fetch(new URL(manifest, location.href));
  const { assets } = await response.json() as { assets: { path: string }[] };
  const images = assets.filter(({ path }) => /\.(webp|png|jpe?g|svg|avif)$/i.test(path));
  await Promise.all([
    document.fonts.load('700 2em "Defense Serif"'),
    document.fonts.load('500 1em "Defense Sans"'),
    ...Array.from({ length: Math.min(images.length, 4) }, async () => {
      let item;
      while ((item = images.shift())) {
        const image = new Image();
        image.src = new URL(item.path, location.href).href;
        await image.decode();
      }
    }),
  ]);
  return { version, reused: result.reused };
}

export function Launch({ children }: { children: ReactNode }) {
  const manifest = document.querySelector<HTMLMetaElement>('meta[name="deck-manifest"]')?.content;
  const cached = typeof window !== 'undefined' && window.isSecureContext && 'serviceWorker' in navigator;
  const [attempt, retry] = useState(0);
  const [ready, setReady] = useState<{ version: string; reused: boolean }>();
  const [progress, setProgress] = useState<Progress>({ loaded: 0, total: 0 });
  const [error, setError] = useState('');
  const [bypass, setBypass] = useState(false);

  useEffect(() => {
    if (!manifest || !cached || bypass) return;
    let current = true;
    void prepare(manifest, (status) => { if (current) setProgress(status); }).then(
      (edition) => { if (current) setReady(edition); },
      (failure: unknown) => { if (current) setError(failure instanceof Error ? failure.message : String(failure)); },
    );
    return () => { current = false; };
  }, [manifest, attempt, cached, bypass]);

  if (!manifest || !cached || bypass) return children;
  if (ready) return <div className="deck-ready" data-deck-version={ready.version} data-deck-cache={ready.reused ? 'reused' : 'prepared'}>{children}</div>;
  const percent = progress.total ? Math.floor(progress.loaded / progress.total * 100) : 0;
  return (
    <main className="deck-launch" aria-label="准备理韵寻踪答辩">
      <section className="deck-launch-copy">
        <p className="deck-launch-kicker">课程设计答辩</p>
        <h1>理韵寻踪</h1>
        <p className="deck-launch-status" role={error ? 'alert' : 'status'}>
          {error || (percent === 100 ? '正在展开画卷…' : '正在准备本次放映的资源…')}
        </p>
        {!error && <div className="deck-launch-progress">
          <progress aria-label="放映资源加载进度" max={100} value={progress.total ? percent : undefined} />
          <span aria-hidden="true">{progress.total ? `${percent}%` : '…'}</span>
        </div>}
        {error && <div className="deck-launch-actions">
          <button type="button" onClick={() => { setError(''); retry(attempt + 1); }}>重试加载</button>
          <button type="button" onClick={() => location.reload()}>重新打开版本</button>
          <button type="button" onClick={() => setBypass(true)}>直接放映（不缓存）</button>
        </div>}
      </section>
    </main>
  );
}
