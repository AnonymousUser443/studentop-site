import { useEffect, useMemo, useRef, useState } from "react";
import { create } from "qrcode/lib/core/qrcode.js";
import type { MusicRuntime } from "../domain";
import { findLyricLineIndex, lyricWordProgress } from "../lyrics";
import { usePlayback, shallowEqual } from "../ui/hooks";
import { Progress, Transport } from "../ui/Player";
import { Icon, TideMark } from "../ui/icons";
import { Cover } from "../ui/shared";
import { KaraokeRoom, type Singer } from "./room";
import s from "./Stage.module.css";

function Invitation({ url }: { url: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);
  const { size, data } = useMemo(() => create(url).modules, [url]);
  const path = useMemo(
    () =>
      Array.from(data, (bit, i) =>
        bit ? "M" + (i % size) + " " + Math.floor(i / size) + "h1v1h-1z" : "",
      ).join(""),
    [data, size],
  );
  const local = ["localhost", "127.0.0.1"].includes(new URL(url).hostname);
  const qr = (
    <svg
      role="img"
      aria-label="扫码加入听潮"
      viewBox={[-4, -4, size + 8, size + 8].join(" ")}
      shapeRendering="crispEdges"
    >
      <path d={path} fill="#082822" />
    </svg>
  );
  return (
    <div className={s.invite}>
      {!local && (
        <>
          <button aria-label="放大入房二维码" onClick={() => dialog.current?.showModal()}>
            {qr}
          </button>
          <dialog ref={dialog} className={s.zoom} onClick={() => dialog.current?.close()}>
            <button aria-label="关闭二维码">{qr}</button>
            <strong>{url.split("#")[1]}</strong>手机扫码加入 · 点击收起
          </dialog>
        </>
      )}
      <div>
        <span>{local ? "本机试麦" : "手机扫码 · 加入房间"}</span>
        <strong>{url.split("#")[1]}</strong>
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setCopied(true);
              setTimeout(() => setCopied(false), 2500);
            } catch {
              window.prompt("复制邀请链接", url);
            }
          }}
        >
          {copied ? "已复制" : "复制邀请链接"}
        </button>
      </div>
      {local && <p>手机接入需配置 TINGCHAO_LAN_IP 并重启开发服务，或使用已部署的 HTTPS 站点。</p>}
    </div>
  );
}

const routes = {
  local: {
    label: "本地直连",
    paths: ["M3 9Q12 1 21 9", "M6 12.5Q12 7 18 12.5", "M9 16Q12 13 15 16", "M12 19v.6"],
  },
  stun: { label: "打洞直连", paths: ["M9 4H4v16h5", "M15 4h5v16h-5", "M2 12h19m-4-4 4 4-4 4"] },
  relay: {
    label: "服务器中转",
    paths: ["M6 17a4 4 0 0 1-1-8 7 7 0 0 1 14 1 4 4 0 0 1-1 7", "M9 20v-8l-2 2", "M15 12v8l2-2"],
  },
  pending: { label: "正在连接", paths: ["M12 3a9 9 0 1 0 9 9", "M12 7v5l4 2"] },
  failed: { label: "连接中断", paths: ["M5 5l14 14", "M19 5 5 19"] },
  direct: {
    label: "设备直连",
    paths: ["M9 14l6-6", "M12 6l2-2a5 5 0 0 1 7 7l-3 3", "M6 10l-3 3a5 5 0 0 0 7 7l3-3"],
  },
};
function LinkState({ singer }: { singer: Singer }) {
  const state =
    singer.failed || singer.pc?.connectionState === "disconnected"
      ? "failed"
      : !singer.ready
        ? "pending"
        : (singer.path ?? "direct");
  const { label, paths } = routes[state];
  const latency = singer.rtt == null ? "—" : singer.rtt;
  const note = label + " · 往返 " + (latency === 0 ? "<1" : latency) + " ms";
  const test = singer.acoustic == null ? "" : "\n上次扩声实测 " + singer.acoustic + " ms";
  return (
    <button
      key={state}
      type="button"
      className={s.link}
      data-route={state}
      aria-label={note}
      data-tip={
        note +
        "\n缓冲目标 " +
        (singer.targetMs ?? "—") +
        " ms\n缓冲峰值 " +
        (singer.peakMs ?? 0) +
        " ms\n近半秒补音 " +
        (singer.plcMs ?? 0) +
        " ms\n" +
        (singer.mode === "relay" ? "" : "修复 " + (singer.repaired ?? 0) + " · ") +
        "丢弃 " +
        (singer.dropped ?? 0) +
        " 次" +
        test
      }
    >
      <span key={state} className={s.reveal}>
        <svg
          viewBox="0 0 24 24"
          width="18"
          height="18"
          stroke="currentColor"
          strokeWidth="1.9"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {paths.map((d, i) => (
            <path key={i} pathLength={1} d={d} style={{ animationDelay: 0.26 + i * 0.14 + "s" }} />
          ))}
        </svg>
        <span className={s.word}>{label}</span>
      </span>
      <span className={s.delay} data-slow={typeof latency === "number" && latency > 50}>
        {latency === 0 ? "<1" : latency}
        <small> ms</small>
      </span>
    </button>
  );
}

function Channel({
  singer,
  room,
  visible,
  remove,
}: {
  singer: Singer;
  room: KaraokeRoom;
  visible: boolean;
  remove: () => void;
}) {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!visible) return;
    const values = new Float32Array(singer.level.fftSize);
    const timer = setInterval(() => {
      singer.level.getFloatTimeDomainData(values);
      let peak = 0;
      for (const n of values) peak = Math.max(peak, Math.abs(n));
      if (bar.current)
        bar.current.style.transform =
          "scaleY(" +
          Math.max(0, Math.min(1, 1 + (20 * Math.log10(Math.max(peak, 0.00001))) / 54)) +
          ")";
    }, 40);
    return () => clearInterval(timer);
  }, [visible, singer]);
  const [showResult, setShowResult] = useState(false);
  useEffect(() => {
    if (singer.measuring || singer.acoustic === undefined) {
      setShowResult(false);
      return;
    }
    setShowResult(true);
    const timer = setTimeout(() => setShowResult(false), 5500);
    return () => clearTimeout(timer);
  }, [singer, singer.measuring, singer.acoustic]);
  const muted = singer.silenced;
  const db = singer.volume === 0 ? "−∞" : (20 * Math.log10(singer.volume)).toFixed(1);
  const description = muted ? "大屏已静音" : singer.muted ? "等待开麦" : "正在演唱";
  return (
    <div className={s.channel} data-quiet={muted || singer.muted} data-slot={singer.slot % 3}>
      <div className={s.channelName}>
        <i aria-hidden="true" />
        <b>{singer.name}</b>
        <button aria-label={"移除 " + singer.name} data-tip="移除麦位" onClick={remove}>
          <Icon name="close" size={13} />
        </button>
      </div>
      <LinkState singer={singer} />
      <div className={s.console}>
        <div className={s.meter}>
          <div ref={bar} />
        </div>
        <div className={s.scale} aria-hidden="true">
          {["0", "9", "18", "27", "36", "45", "54"].map((x) => (
            <span key={x}>{x}</span>
          ))}
        </div>
        <input
          aria-label={singer.name + " 音量"}
          type="range"
          min={0}
          max={1.5}
          step={0.01}
          value={singer.volume}
          aria-valuetext={db + " 分贝"}
          onChange={(e) => room.mix(singer, +e.target.value, muted)}
        />
      </div>
      <div className={s.reading}>
        <output>
          {db} <small>dB</small>
        </output>
        <button
          className={s.test}
          aria-disabled={!room.canMeasure(singer)}
          aria-label={"测量扩声延迟 " + singer.name}
          data-tip={
            room.canMeasure(singer)
              ? "播放短测试音，测量扩声延迟。请先暂停伴奏。"
              : "测延迟需开麦并开启扩声"
          }
          onClick={() => room.testLatency(singer)}
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          >
            <circle cx="12" cy="14" r="8" />
            <path d="M10 2h4M12 2v4m0 8 4-4m2-3 2-2" />
          </svg>
        </button>
      </div>
      {(showResult || singer.measuring) && (
        <span role="status" className={s.result} data-slow={(singer.acoustic ?? 0) > 50}>
          {singer.measuring
            ? "测量中…"
            : singer.acoustic == null
              ? "未检测到测试音"
              : "扩声 " + singer.acoustic + " ms"}
        </span>
      )}
      <button
        className={s.mute}
        aria-label={(muted ? "恢复 " : "静音 ") + singer.name}
        data-tip={description + " · " + (muted ? "恢复" : "静音")}
        data-muted={muted}
        onClick={() => room.mix(singer, singer.volume, !muted)}
      >
        <Icon name={muted ? "muted" : "volume"} size={15} />
        <span>CH {String(singer.slot + 1).padStart(2, "0")}</span>
      </button>
    </div>
  );
}

function Lyrics({ runtime, active }: { runtime: MusicRuntime; active: boolean }) {
  const {
    lyrics,
    positionMs: t,
    currentTrack: track,
  } = usePlayback(runtime, (v) => v, Object.is, active);
  const lines = lyrics?.lines || [];
  const low = findLyricLineIndex(lines, t) + 1;
  const line = lines[low - 1];
  return (
    <div className={s.lyrics}>
      <p>{lines[low - 2]?.text || " "}</p>
      <h1>
        {!line
          ? track?.title || "今晚，一起唱"
          : line.words.length
            ? line.words.map((w, i) => {
                const pct = lyricWordProgress(w, t) * 100;
                return (
                  <span
                    key={i}
                    style={{
                      backgroundImage:
                        "linear-gradient(90deg,#ffdf96 " + pct + "%,#fffdf2 " + pct + "%)",
                    }}
                  >
                    {w.text}
                  </span>
                );
              })
            : line.text}
      </h1>
      <p>
        {lines[low]?.text ||
          (!track ? "从听潮选一首歌，或直接开麦清唱" : !lines.length ? "当前歌曲暂无同步歌词" : " ")}
      </p>
    </div>
  );
}

type Props = {
  runtime: MusicRuntime;
  open: boolean;
  active: boolean;
  back: () => void;
  search: () => void;
  onLive: (v: boolean) => void;
};
export default function Stage({ runtime, open, active, back, search, onLive }: Props) {
  const root = useRef<HTMLElement>(null),
    owner = useRef<KaraokeRoom | null>(null);
  const [, paint] = useState(0),
    [error, setError] = useState(""),
    [full, setFull] = useState(false),
    [panel, setPanel] = useState(true);
  const visible = active && open;
  const { track, volume, muted } = usePlayback(
    runtime,
    (v) => ({ track: v.currentTrack, volume: v.volume, muted: v.muted }),
    shallowEqual,
    visible,
  );
  const room = owner.current;
  const redraw = () => paint((n) => n + 1);
  const stop = (message = "") => {
    owner.current?.close();
    owner.current = null;
    onLive(false);
    setError(message);
    redraw();
  };
  const start = async () => {
    if (owner.current) return;
    setError("");
    let instance: KaraokeRoom | undefined;
    try {
      if (!window.RTCPeerConnection || !window.AudioContext) throw Error("当前浏览器不支持无线麦克风");
      instance = new KaraokeRoom(runtime, redraw, stop);
      owner.current = instance;
      redraw();
      await instance.open();
      if (owner.current === instance) onLive(true);
    } catch (e) {
      if (!instance || owner.current === instance) stop(e instanceof Error ? e.message : "无法创建房间");
    }
  };
  useEffect(() => {
    const changed = () => setFull(document.fullscreenElement === root.current);
    document.addEventListener("fullscreenchange", changed);
    return () => {
      document.removeEventListener("fullscreenchange", changed);
      owner.current?.close();
      owner.current = null;
    };
  }, []);
  const leaveView = (fn: () => void) => {
    if (document.fullscreenElement === root.current) void document.exitFullscreen();
    fn();
  };
  const fail = () => setError("操作未完成，请检查连接后重试。");
  return (
    <section ref={root} className={s.stage} hidden={!open} aria-label="听潮 K 歌房" data-panel={panel}>
      <img className={s.art} src="/assets/img/music/night-tide.webp" alt="" />
      <header>
        <button onClick={() => leaveView(back)}>
          <Icon name="back" size={16} />
          返回听潮
        </button>
        <b>
          <TideMark size={26} />
          听潮 · K 歌房
        </b>
        <div>
          <button onClick={() => setPanel(!panel)} aria-expanded={panel}>
            <Icon name="mic" size={17} />
            {panel ? "收起麦位" : "展开麦位"}
          </button>
          {document.fullscreenEnabled && (
            <button
              onClick={() =>
                void (full ? document.exitFullscreen() : root.current!.requestFullscreen()).catch(fail)
              }
            >
              <Icon name="expand" size={16} />
              {full ? "退出全屏" : "全屏"}
            </button>
          )}
        </div>
      </header>
      <div className={s.body}>
        <main>
          <div className={s.song}>
            {track ? (
              <>
                <Cover src={track.coverUrl} />
                <div>
                  <b>{track.title}</b>
                  <span>{track.artists.map((x) => x.name).join(" / ")}</span>
                </div>
              </>
            ) : (
              <span>清唱模式</span>
            )}
            <button onClick={() => leaveView(search)}>
              <Icon name="search" size={16} />
              去点歌
            </button>
          </div>
          <Lyrics runtime={runtime} active={visible} />
          <div className={s.controls}>
            <Transport runtime={runtime} active={visible} onError={fail} />
            <Progress runtime={runtime} active={visible} />
          </div>
        </main>
        {panel && (
          <aside data-live={!!room?.ticket}>
            {!room?.ticket ? (
              <div className={s.lobby}>
                <div className={s.emblem}>
                  <Icon name="mic" size={38} />
                </div>
                <h2>手机变麦克风</h2>
                <p>在大屏创建房间，朋友用手机扫码连麦，最多 6 人一起唱。</p>
                <button className={s.primary} disabled={!!room} onClick={() => void start()}>
                  {room ? "正在创建…" : "创建 K 歌房"}
                </button>
                <small>先调低音量，让手机远离音箱。</small>
              </div>
            ) : (
              <>
                <Invitation url={room.ticket.url} />
                <div className={s.count}>
                  <b>麦位 · {room.singers.length} / 6</b>
                  <button onClick={() => room.mix(null, room.volume, !room.muted)}>
                    {room.muted ? "恢复人声" : "全部静音"}
                  </button>
                </div>
                <div className={s.people} data-count={room.singers.length}>
                  {room.singers.length === 0 && (
                    <p>
                      等待朋友加入…
                      <br />
                      手机入房后，点「开麦」开始唱。
                    </p>
                  )}
                  {room.singers.map((x) => (
                    <Channel
                      key={x.uid}
                      singer={x}
                      room={room}
                      visible={visible}
                      remove={() => void room.remove(x).catch(fail)}
                    />
                  ))}
                </div>
                <button
                  className={s.dsp}
                  disabled={!room.available}
                  aria-pressed={room.available && room.processing}
                  onClick={() => room.toggleProcessing()}
                  data-tip="抑制音箱回声和多麦重复拾音"
                >
                  <Icon name="waveform" size={16} />
                  回声与串扰抑制
                  <span>
                    {!room.available
                      ? "不可用"
                      : !room.processing
                        ? "关"
                        : room.hasReference
                          ? "人声 + 音乐"
                          : "人声"}
                  </span>
                </button>
                {room.suspended && (
                  <button className={s.primary} onClick={() => void room.resume().catch(fail)}>
                    恢复大屏扩声
                  </button>
                )}
                <label>
                  人声
                  <input
                    type="range"
                    aria-label="人声总音量"
                    min={0}
                    max={1}
                    step={0.01}
                    value={room.muted ? 0 : room.volume}
                    onChange={(e) => room.mix(null, +e.target.value, false)}
                  />
                  {Math.round((room.muted ? 0 : room.volume) * 100)}%
                </label>
              </>
            )}
            <label>
              音乐
              <input
                type="range"
                aria-label="伴奏音量"
                min={0}
                max={1}
                step={0.01}
                value={muted ? 0 : volume}
                onChange={(e) => {
                  runtime.setMuted(false);
                  runtime.setVolume(+e.target.value);
                }}
              />
              {Math.round((muted ? 0 : volume) * 100)}%
            </label>
            {room?.ticket && (
              <button className={s.end} onClick={() => stop()}>
                结束房间
              </button>
            )}
          </aside>
        )}
      </div>
      {(error || room?.warning) && (
        <button role="alert" className={s.error} onClick={() => setError("")}>
          {error || room?.warning}
        </button>
      )}
    </section>
  );
}
