import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode, RefObject } from 'react';
import campus from './assets/evidence/campus.webp';
import map from './assets/evidence/map.webp';
import studio from './assets/evidence/studio.webp';
import hud from './assets/evidence/hud.webp';
import wencuiSeal from './assets/evidence/wencui-seal.webp';
import guide from './assets/zhiye/half-guide.webp';
import discoverGuest from './assets/zhiye/peek-stars.webp';
import before from './assets/evidence/paper-before.webp';
import after from './assets/evidence/paper-after.webp';
import discovery from './assets/evidence/paper-iterations/reveal.webp';
import finale from './assets/evidence/finale.webp';
import route from './assets/art/route.webp';
import type { Slide } from './deck';
import { Actor } from './StageActs';
import './frames.css';

const finaleVideo = `${import.meta.env.BASE_URL}media/ten-sights.mp4`;
const studioVideo = `${import.meta.env.BASE_URL}media/studio-sync.mp4`;

type FrameId = 'journey-window' | 'campus-map' | 'north-lake' | 'studio-map' | 'jade-world'
  | 'travel-hud' | 'checkin-seal' | 'culture-seal' | 'paper' | 'finale';

function EvidenceFrame({ id, className, media, children, expanded, guest, actor }: {
  id: FrameId;
  className: string;
  media: ReactNode;
  children: ReactNode;
  expanded?: boolean;
  guest?: { src: string; alt: string };
  actor?: ReactNode;
}) {
  return (
    <figure className={`stage-frame evidence-frame ${className}`} data-frame={id} data-expanded={expanded}>
      {guest && <img className="frame-guest" src={guest.src} alt={guest.alt} draggable="false" />}
      <div className="frame-window">
        <div className="frame-aperture" data-frame-media>{media}</div>
        <div className="frame-trim" aria-hidden="true">
          <div className="frame-rail frame-rail--near" /><div className="frame-rail frame-rail--far" />
          <i /><i /><i /><i />
        </div>
      </div>
      <figcaption>{children}</figcaption>
      {actor}
    </figure>
  );
}

export function Exhibit({ layout, active, preview, videoRef, sceneId }: {
  layout: Slide['layout'];
  active: boolean;
  preview: boolean;
  videoRef?: RefObject<HTMLVideoElement | null>;
  sceneId?: string;
}) {
  switch (layout) {
    case 'editorial':
      return (
        <ol className="intro-trail">
          <li><b>走进校园</b><span>以北理工良乡校区为游戏世界</span></li>
          <li><b>留下足迹</b><span>发现地点、现场打卡、收进图鉴</span></li>
          <li><b>继续共创</b><span>让团队能协作更新这张地图</span></li>
        </ol>
      );
    case 'journey':
      return <Journey preview={preview} first={sceneId === 'journey-discover' ? 1 : sceneId === 'journey-collect' ? 3 : 0} />;
    case 'geo':
      return (
        <>
          <EvidenceFrame id="campus-map" className="geo-map" media={<img src={map} alt="理韵寻踪产品中的艺术化校园地图" />}>
            玩家端地图实录
          </EvidenceFrame>
          <EvidenceFrame id="north-lake" className="geo-photo" media={<img src={campus} alt="北理工良乡校区北湖实拍" />}>
            良乡校区 · 北湖实拍
          </EvidenceFrame>
          <ol className="geo-flow" aria-label="地图标定与到达判定流程">
            <li>WGS84 经纬度</li><li>TPS 与加权仿射</li><li>手绘地图 UV</li><li>到达范围判定</li>
          </ol>
        </>
      );
    case 'architecture':
      return <Architecture cast={sceneId === 'architecture'} />;
    case 'studio':
      return (
        <>
          <StudioScreen active={active} preview={preview} playback={sceneId === 'studio-sync'} />
          <ol className="studio-flow">
            <li><b>协同编辑</b><span>景点、分区、图文与打卡范围</span></li>
            <li><b>实时同步</b><span>SSE 传播更新，按字段处理冲突</span></li>
            <li><b>预览发布</b><span>在玩家端预览草稿，按版本发布</span></li>
          </ol>
        </>
      );
    case 'aesthetics':
      return <Aesthetics rolling={sceneId === 'aesthetics-palette'} />;
    case 'hud':
      return (
        <>
          <EvidenceFrame id="travel-hud" className="hud-shot" media={<img src={hud} alt="游戏主场景仍然可见，旅途手札从画面一侧展开" />}>
            旅途手札展开时，校园地图仍在背后
          </EvidenceFrame>
          <dl className="hud-meaning">
            <div><dt><HudIcon kind="menu" />菜单</dt><dd>一侧展开，地图继续在场</dd></div>
            <div><dt><HudIcon kind="landmark" />地标</dt><dd>仍在校园里阅读与探索</dd></div>
            <div><dt><HudIcon kind="catalog" />图鉴</dt><dd>回看已经留下的旅途足迹</dd></div>
          </dl>
          <EvidenceFrame id="checkin-seal" className="hud-checkin" media={<img src={wencuiSeal} alt="文萃圆楼实拍进入打卡复现后，游戏的相纸落下朱印" />}>
            文萃圆楼实拍 · 游戏打卡复现
          </EvidenceFrame>
        </>
      );
    case 'culture':
      return <Culture preview={preview} first={sceneId === 'culture-seal' ? 2 : sceneId === 'culture-paper' ? 1 : 0} />;
    case 'refinement':
      return <PaperReveal preview={preview} />;
    case 'delivery':
      return (
        <>
          <img className="delivery-landscape" src={route} alt="" />
          <ol className="delivery-flow" aria-label="生产发布路径">
            <li><b>合并</b><span>Git / PR</span></li>
            <li><b>构建</b><span>不可变版本 · 资源校验</span>{sceneId === 'delivery' && <Actor pose="pack" />}</li>
            <li><b>上线</b><span>切换发布 · 公网验收</span>{sceneId === 'delivery' && <Actor pose="launch" />}</li>
            <li><b>维护</b><span>健康检查 · 备份与回滚</span>{sceneId === 'delivery' && <Actor pose="maintain" />}</li>
          </ol>
          <div className="delivery-server">
            <p>Raspberry Pi · Nginx · frp · HTTPS</p>
            <ul aria-label="独立部署的服务"><li>玩家端</li><li>账户 API</li><li>内容工坊</li></ul>
          </div>
        </>
      );
    case 'finale':
      return <FinaleScreen active={active} preview={preview} videoRef={videoRef} />;
    default:
      return null;
  }
}

function StudioScreen({ active, preview, playback }: { active: boolean; preview: boolean; playback: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (active) return;
    const current = video.current;
    if (current) {
      current.pause();
      if (current.currentTime !== 0) current.currentTime = 0;
    }
    setExpanded(false);
  }, [active]);

  if (preview || !playback) {
    return (
      <EvidenceFrame id="studio-map" className="studio-shot" media={<img src={studio} alt="内容工坊中的校园地图和标注工具界面" />}
        actor={!playback && <Actor pose="brush" />}>
        内容工坊 · 编辑中的隔离草稿
      </EvidenceFrame>
    );
  }

  function play() {
    const current = video.current;
    if (!current) return;
    void current.play().catch(() => {
      if (current.closest('.slide')?.classList.contains('active')) setFailed(true);
    });
  }

  function close() {
    video.current?.pause();
    setExpanded(false);
  }

  return (
    <EvidenceFrame id="studio-map" className="studio-shot studio-replay" expanded={expanded} media={<>
      <video ref={video} aria-label="团队工坊双窗口实时编辑与同步的实录" playsInline
        controls={active && expanded} preload={active ? 'metadata' : 'none'} poster={studio} src={studioVideo}
        onPlay={() => { setExpanded(true); setFailed(false); }} />
      {active && !expanded && <button type="button" className="finale-play" onClick={play}>
        <span aria-hidden="true">▶</span> 播放协作实录
      </button>}
    </>}>
      <span>{failed ? '暂时无法播放，画面保留工坊截图。' : '内容工坊 · 两个真实会话 · 本地隔离草稿'}</span>
      {active && expanded && <button type="button" className="finale-close" onClick={close}>收起画面</button>}
    </EvidenceFrame>
  );
}

const journeyStops = [
  { name: '探索', description: '循着地图与方位走进校园', art: map, alt: '玩家端校园地图' },
  { name: '发现', description: '踏进区域，揭开宣纸后的风景', art: discovery, alt: '玩家视角中的北湖区域与已揭开的校园地图' },
  { name: '打卡', description: '到达地标，拍照并落下朱印', art: wencuiSeal, alt: '文萃圆楼实拍与打卡落印复现' },
  { name: '收藏', description: '把到访的地点收入旅途手札', art: hud, alt: '玩家的旅途手札与地图' },
  { name: '终章', description: '完成十景，在终章回看整段旅程', art: finale, alt: '十景成卷的体素组装画面' },
] as const;

function Journey({ preview, first }: { preview: boolean; first: number }) {
  const [selected, setSelected] = useState(first);
  const stop = journeyStops[selected];
  return (
    <>
      <ol className="journey-steps" data-journey aria-label="理韵寻踪的玩家旅程">
        {journeyStops.map((item, index) => (
          <li key={item.name}>
            <button type="button" aria-pressed={selected === index} tabIndex={preview ? -1 : undefined}
              onClick={() => setSelected(index)}>{item.name}</button>
          </li>
        ))}
      </ol>
      <div className="journey-text" aria-live="polite">
        <p>{stop.description}</p>
      </div>
      <EvidenceFrame id="journey-window" className="journey-shot"
        guest={first === 1 && selected === 1 ? { src: discoverGuest, alt: '知野看到地图揭景，眼睛一亮' } : undefined}
        media={<img className="frame-page-turn" key={stop.art} src={stop.art} alt={stop.alt} />}>
        {selected === 2 ? '文萃圆楼实拍 · 游戏打卡复现' : `${stop.name} · 玩家端实录`}
      </EvidenceFrame>
    </>
  );
}

function Architecture({ cast }: { cast: boolean }) {
  return (
    <div className="architecture-board" data-architecture>
      <div className="architecture-port">
        <p>玩家端</p>
        <span>校园地图 · 定位 · HUD · 图鉴</span>
        {cast && <Actor pose="player" />}
      </div>
      <div className="architecture-port">
        <p>内容工坊</p>
        <span>地标、分区与打卡范围 · SSE 协作</span>
        {cast && <Actor pose="developer" />}
      </div>
      <div className="architecture-path"><span>账户、足迹与打卡</span></div>
      <div className="architecture-path"><span>草稿、审核与发布</span></div>
      <div className="architecture-foundation"><b>账户 API</b><span>身份与进度写入 SQLite</span></div>
      <div className="architecture-foundation"><b>版本化内容</b><span>发布后的地图与内容进入玩家端</span></div>
    </div>
  );
}

const palette = [
  ['苍玉', '#244539'],
  ['竹青', '#6d885a'],
  ['淡金', '#d9bd79'],
  ['宣白', '#eee6cc'],
  ['朱砂', '#9b443b'],
] as const;

function HudIcon({ kind }: { kind: 'menu' | 'landmark' | 'catalog' }) {
  const paths = {
    menu: 'M5 7h14M5 12h14M5 17h10',
    landmark: 'M12 21s6-5.3 6-11a6 6 0 1 0-12 0c0 5.7 6 11 6 11Z M12 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
    catalog: 'M12 6C9 4 6 4 3 5v13c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v13M6 8h3M6 11h3m6-3h3m-3 3h3',
  };
  return <svg className="hud-symbol" viewBox="0 0 24 24" aria-hidden="true"><path d={paths[kind]} /></svg>;
}

function ColorValue({ color, rolling, row }: { color: string; rolling: boolean; row: number }) {
  const hex = color.toUpperCase();
  if (!rolling) return <code>{hex}</code>;
  return (
    <code className="palette-hex" style={{ '--hex-row': row } as CSSProperties}>
      <span className="hex-exact">{hex}</span>
      <span className="hex-reels" aria-hidden="true">
        #{[...hex.slice(1)].map((digit, index) => {
          const value = Number.parseInt(digit, 16);
          const steps = [9, 5, 2].map((offset) => ((value + offset) % 16).toString(16).toUpperCase());
          return (
            <span className="hex-window" key={index} style={{ '--hex-digit': index } as CSSProperties}>
              <span className="hex-reel">{[...steps, digit].map((step) => <span key={step}>{step}</span>)}</span>
            </span>
          );
        })}
      </span>
    </code>
  );
}

function Aesthetics({ rolling }: { rolling: boolean }) {
  return (
    <>
      <EvidenceFrame id="jade-world" className="aesthetics-shot"
        guest={!rolling ? { src: guide, alt: '知野探出半身，指向游戏画面' } : undefined}
        media={<img src={hud} alt="游戏手札使用苍玉底色、淡金边饰与宣纸肌理" />}>
        玩家端实录 · 旅途手札
      </EvidenceFrame>
      <ul className="aesthetics-palette" aria-label="新国风色彩在产品中的示例">
        {palette.map(([name, color], row) => (
          <li key={name}><i style={{ backgroundColor: color }} aria-hidden="true" /><span>{name}</span>
            <ColorValue color={color} rolling={rolling} row={row} />
          </li>
        ))}
      </ul>
    </>
  );
}

const cultureObjects = [
  { name: '宣纸', meaning: '未知', art: before, note: '纸层保留还没到过的区域。' },
  { name: '揭景', meaning: '发现', art: after, note: '抵达后露出区域图案和地标。' },
  { name: '朱印', meaning: '抵达', art: wencuiSeal, note: '文萃圆楼实拍 · 游戏打卡复现 · 摄影 BLACKCATKYO' },
  { name: '明信片', meaning: '记忆', art: hud, note: '到访后，地标留在个人旅途手札里。' },
] as const;

function Culture({ preview, first }: { preview: boolean; first: number }) {
  const [selected, setSelected] = useState(first);
  const item = cultureObjects[selected];
  return (
    <>
      <div className="culture-objects" aria-label="文化元素及其交互含义">
        {cultureObjects.map((object, index) => (
          <button key={object.name} type="button" aria-pressed={selected === index} tabIndex={preview ? -1 : undefined}
            onClick={() => setSelected(index)}><b>{object.name}</b><span>→</span>{object.meaning}</button>
        ))}
      </div>
      <EvidenceFrame id="culture-seal" className="culture-shot"
        media={<img className="frame-page-turn" key={item.art} src={item.art} alt={`${item.name}在产品中的交互画面`} />}>
        <span aria-live="polite">{item.note}</span>
      </EvidenceFrame>
    </>
  );
}

function FinaleScreen({ active, preview, videoRef }: {
  active: boolean;
  preview: boolean;
  videoRef?: RefObject<HTMLVideoElement | null>;
}) {
  const [expanded, setExpanded] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (active) return;
    const current = videoRef?.current;
    if (current) {
      current.pause();
      if (current.currentTime !== 0) current.currentTime = 0;
    }
    setExpanded(false);
  }, [active, videoRef]);

  function play() {
    void videoRef?.current?.play().catch(() => setFailed(true));
  }

  return (
    <EvidenceFrame id="finale" className="finale-screen" expanded={expanded} media={<>
      {preview ? <img src={finale} alt="《十景成卷》中，文萃圆楼正在进行体素组装" />
        : <video ref={videoRef} aria-label="《十景成卷》产品演出回放" playsInline
            controls={active && expanded} preload={active ? 'metadata' : 'none'} poster={finale} src={finaleVideo}
            onPlay={() => { setExpanded(true); setFailed(false); }} />}
      {active && !preview && !expanded && <button type="button" className="finale-play" onClick={play}><span aria-hidden="true">▶</span> 播放终章</button>}
    </>}>
        <span>{failed ? '视频暂时无法播放，可先看画面中的体素组装截帧。' : '游戏终章 · 开发版实录'}</span>
        {active && !preview && (expanded
          ? <button type="button" className="finale-close" onClick={() => { videoRef?.current?.pause(); setExpanded(false); }}>收起画面</button>
          : <span className="finale-shortcut">V 播放／暂停</span>)}
    </EvidenceFrame>
  );
}

function PaperReveal({ preview }: { preview: boolean }) {
  const [cut, setCut] = useState(55);
  return (
    <>
      <EvidenceFrame id="paper" className="paper-proof" media={
        <div className="paper-images" role="img" aria-label="北湖在同一相机下，左侧为宣纸覆盖，右侧为揭景后的地图">
          <img src={after} alt="" />
          <img className="paper-covered" src={before} alt="" style={{ clipPath: `inset(0 ${100 - cut}% 0 0)` }} />
          <div className="paper-seam" style={{ left: `${cut}%` }} aria-hidden="true"><span>↔</span></div>
          <span className="paper-tag">宣纸覆盖</span>
          <span className="paper-tag paper-tag--after">完成揭景</span>
          {!preview && (
            <input aria-label="拖动对比宣纸覆盖和完成揭景" type="range" min="3" max="97" value={cut}
              onChange={(event) => setCut(Number(event.currentTarget.value))} />
          )}
        </div>
      }>
        同一北湖区域 · 左右拖动查看实录
      </EvidenceFrame>
      <ol className="refinement-decisions">
        <li><b>试纹样</b><span>银杏、山川与叶片堆叠</span></li>
        <li><b>做取舍</b><span>人工试用后回退堆叠方案</span></li>
        <li><b>改结构</b><span>用整幅宣纸重做地图遮罩</span></li>
      </ol>
    </>
  );
}
