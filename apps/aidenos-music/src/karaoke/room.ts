import type { MusicRuntime } from "../domain";
type Guest = {
  mode: "local" | "stun" | "relay";
  uid: string;
  name: string;
  muted: boolean;
  offer?: string;
};
export type Singer = Guest & {
  slot: number;
  pc?: RTCPeerConnection;
  socket?: WebSocket;
  ready?: boolean;
  channel?: RTCDataChannel;
  playout?: AudioWorkletNode;
  probe?: number;
  rtt?: number;
  peakMs?: number;
  targetMs?: number;
  plcMs?: number;
  repaired?: number;
  dropped?: number;
  acoustic?: number | null;
  measuring?: boolean;
  path?: "local" | "stun" | "relay";
  level: AnalyserNode;
  gain: GainNode;
  volume: number;
  silenced: boolean;
  failed?: boolean;
};
type Ticket = { id: string; key: string; url: string; stun: string[] };
class Rejected extends Error {}

async function request<T>(csrf: string, action: string, fields: object = {}): Promise<T> {
  const response = await fetch("/__desktop/karaoke", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Desktop-CSRF": csrf },
    body: JSON.stringify({ action, ...fields }),
    keepalive: action === "end",
    signal: AbortSignal.timeout(6500),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) throw new Rejected(result?.error || "请检查听潮房间服务是否已启动");
  return result;
}

// Gather a single SDP per attempt, enabling STUN only on the second attempt.
async function answer(pc: RTCPeerConnection, offer: string) {
  await pc.setRemoteDescription({ type: "offer", sdp: offer });
  await pc.setLocalDescription(await pc.createAnswer());
  if (pc.iceGatheringState !== "complete")
    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, pc.getConfiguration().iceServers?.length ? 3500 : 1600);
      pc.onicegatheringstatechange = () => {
        if (pc.iceGatheringState === "complete") {
          clearTimeout(timer);
          resolve();
        }
      };
    });
  return pc.localDescription!.sdp;
}

async function measure(s: Singer) {
  if (!s.pc || !s.ready) return;
  const stats = await s.pc.getStats();
  stats.forEach((report) => {
    if (report.type !== "transport") return;
    const pair = stats.get(report.selectedCandidatePairId);
    if (!pair) return;
    const kinds = [
      stats.get(pair.localCandidateId)?.candidateType,
      stats.get(pair.remoteCandidateId)?.candidateType,
    ];
    if (kinds.every((k) => k === "host")) s.path = "local";
    else if (kinds.some((k) => k === "srflx" || k === "prflx")) s.path = "stun";
  });
}

export class KaraokeRoom {
  private ctx = new AudioContext({ latencyHint: "interactive" });
  private master = this.ctx.createGain();
  private dsp?: AudioWorkletNode;
  private music?: MediaStreamAudioSourceNode;
  private reference?: MediaStream;
  private unsubscribe?: () => void;
  processing = true;
  get available() {
    return !!this.dsp;
  }
  get hasReference() {
    return !!this.music;
  }
  private csrf = "";
  private timer = 0;
  private closed = false;
  private failures = 0;
  private lastMeasure = 0;
  private peers = new Map<string, Singer>();
  ticket?: Ticket;
  volume = 0.55;
  muted = false;
  warning = "";
  constructor(
    private runtime: MusicRuntime,
    private update: () => void,
    private onEnd: (message: string) => void,
  ) {
    this.master.gain.value = this.volume;
    this.master.connect(this.ctx.destination);
    this.ctx.onstatechange = () => {
      if (!this.closed) this.update();
    };
    window.addEventListener("pagehide", this.close);
  }
  get suspended() {
    return this.ctx.state !== "running";
  }
  get singers() {
    return [...this.peers.values()].sort((a, b) => a.slot - b.slot);
  }
  resume = () => this.ctx.resume();
  toggleProcessing() {
    this.processing = !this.processing;
    this.dsp?.port.postMessage({ enabled: this.processing });
    this.update();
  }
  private setupReference() {
    let last = "",
      volume = -1;
    const sync = () => {
      const state = this.runtime.getSnapshot();
      const next = state.muted ? 0 : state.volume;
      if (volume !== next) {
        volume = next;
        this.dsp?.port.postMessage({ music: volume });
      }
      const source = state.status === "playing" ? state.source?.url || "" : "";
      if (last === source) return;
      last = source;
      this.clearReference();
      try {
        if (!source || !this.dsp) return;
        this.reference = this.runtime.captureReference?.();
        if (!this.reference?.getAudioTracks().length) return;
        this.music = this.ctx.createMediaStreamSource(this.reference);
        this.music.connect(this.dsp, 0, 6);
      } catch {
        this.clearReference();
      }
    };
    this.unsubscribe = this.runtime.subscribe(sync);
    sync();
  }
  private clearReference() {
    this.reference?.getTracks().forEach((track) => track.stop());
    this.music?.disconnect();
    this.reference = undefined;
    this.music = undefined;
  }
  private bypass() {
    this.unsubscribe?.();
    this.clearReference();
    this.dsp?.disconnect();
    this.dsp = undefined;
    this.master.gain.value = this.muted ? 0 : this.volume;
    for (const s of this.singers) {
      s.gain.disconnect();
      s.gain.connect(this.master);
    }
    this.update();
  }
  async open() {
    await this.resume();
    if (this.closed) return;
    if (!this.ctx.audioWorklet) throw Error("请使用支持低延迟音频的 HTTPS 浏览器");
    await this.ctx.audioWorklet.addModule("/assets/js/tingchao-dsp.js");
    try {
      if (this.closed) return;
      this.dsp = new AudioWorkletNode(this.ctx, "tingchao-mixer", {
        numberOfInputs: 7,
        numberOfOutputs: 1,
        outputChannelCount: [1],
        channelCount: 1,
        channelCountMode: "explicit",
      });
      this.dsp.port.onmessage = ({ data }) => {
        const singer = this.singers.find((v) => v.slot === data.slot && v.measuring);
        if (!singer) return;
        singer.acoustic = data.ms;
        singer.measuring = false;
        this.update();
      };
      this.dsp.onprocessorerror = () => {
        if (!this.closed) this.bypass();
      };
      this.master.gain.value = 1;
      this.dsp.connect(this.master);
      this.setupReference();
    } catch {
      if (!this.closed) this.bypass();
    }
    if (this.closed) return;
    const auth = await fetch("/__desktop/auth", {
      cache: "no-store",
      signal: AbortSignal.timeout(6500),
    }).then((r) => r.json());
    if (!auth.authenticated || !auth.csrfToken) throw Error("请先解锁 AidenOS 桌面");
    if (this.closed) return;
    this.csrf = auth.csrfToken;
    this.ticket = await request<Ticket>(this.csrf, "create");
    if (this.closed) return this.end();
    this.update();
    void this.refresh();
  }
  private send<T>(action: string, fields: object = {}) {
    return request<T>(this.csrf, action, { id: this.ticket!.id, key: this.ticket!.key, ...fields });
  }
  private async refresh() {
    if (this.closed) return;
    try {
      const { users } = await this.send<{ users: Guest[] }>("list");
      if (this.closed) return;
      this.warning = "";
      this.failures = 0;
      const measureNow = performance.now() - this.lastMeasure > 2000;
      if (measureNow) this.lastMeasure = performance.now();
      for (const singer of this.singers) {
        if (!users.some((u) => u.uid === singer.uid)) this.drop(singer);
        else if (measureNow) void measure(singer).catch(() => {});
      }
      for (const user of users) {
        const singer = this.peers.get(user.uid);
        if (singer?.mode === user.mode) {
          if (!singer.muted && user.muted) singer.playout?.port.postMessage("mute");
          singer.muted = user.muted;
        } else if (user.offer || user.mode === "relay") {
          if (singer) this.drop(singer);
          void this.connect(user, singer);
        }
      }
    } catch (error) {
      if (this.closed) return;
      if (error instanceof Rejected || ++this.failures >= 3) {
        this.close();
        this.onEnd(error instanceof Rejected ? error.message : "房间服务断开，请重新建房");
        return;
      }
      this.warning = "正在恢复房间连接…";
    }
    this.update();
    this.timer = window.setTimeout(() => void this.refresh(), 850);
  }
  private async connect(user: Guest, previous?: Singer) {
    const gain = this.ctx.createGain(),
      level = this.ctx.createAnalyser();
    level.fftSize = 256;
    const slot = previous?.slot ?? [0, 1, 2, 3, 4, 5].find((i) => !this.singers.some((s) => s.slot === i))!;
    const singer: Singer = {
      ...user,
      slot,
      level,
      gain,
      volume: previous?.volume ?? 1,
      silenced: previous?.silenced ?? false,
      path: user.mode === "relay" ? "relay" : undefined,
    };
    this.peers.set(user.uid, singer);
    const active = () => this.peers.get(user.uid) === singer && !this.closed;
    gain.gain.value = singer.silenced ? 0 : singer.volume;
    level.connect(gain);
    if (this.dsp) gain.connect(this.dsp, 0, slot);
    else gain.connect(this.master);
    try {
      const rate = user.mode === "relay" ? 24000 : 48000;
      const playout = (singer.playout = new AudioWorkletNode(this.ctx, "tingchao-playout", {
        numberOfInputs: 0,
        numberOfOutputs: 1,
        outputChannelCount: [1],
        processorOptions: { rate },
      }));
      playout.connect(level);
      playout.port.onmessage = ({ data }) => {
        singer.peakMs = Math.round(data.peakMs);
        singer.targetMs = data.targetMs;
        singer.plcMs = data.plcMs;
        singer.repaired = data.repaired;
        singer.dropped = data.dropped;
      };
      if (user.mode === "relay") {
        const url = new URL("/__desktop/karaoke/audio", location.href);
        url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
        const ws = (singer.socket = new WebSocket(url));
        const { id, key } = this.ticket!;
        ws.onopen = () => {
          if (active()) ws.send(JSON.stringify({ id, key, uid: singer.uid }));
        };
        this.listen(singer, ws, active);
        return;
      }
      const pc = (singer.pc = new RTCPeerConnection({
        iceServers: user.mode === "local" ? [] : this.ticket!.stun.map((urls) => ({ urls })),
      }));
      pc.onconnectionstatechange = () => {
        if (active()) this.update();
      };
      pc.ondatachannel = ({ channel }) => {
        if (!active() || singer.channel || channel.label !== "tingchao-pcm") {
          channel.close();
          return;
        }
        singer.channel = channel;
        this.listen(singer, channel, active);
      };
      const sdp = await answer(pc, user.offer!);
      if (active()) await this.send("answer", { uid: user.uid, mode: user.mode, answer: sdp });
    } catch {
      singer.failed = true;
      singer.pc?.close();
      if (active()) this.update();
    }
  }
  private listen(s: Singer, transport: WebSocket | RTCDataChannel, active: () => boolean) {
    transport.binaryType = "arraybuffer";
    let sent = 0,
      seq = 0,
      probe = "";
    const ping = () => {
      if (!active() || (transport.readyState !== 1 && transport.readyState !== "open")) return;
      if (probe && seq % 4 === 0) s.rtt = undefined;
      sent = performance.now();
      // Old guests ignore this capability and keep sending 392-byte packets.
      if (s.channel && seq < 3) transport.send("pcm-red1");
      probe = "p" + ++seq + "," + (s.rtt ?? -1) + (s.channel && s.path ? "," + s.path : "");
      transport.send(probe);
    };
    const ready = () => {
      if (!active() || s.ready) return;
      s.ready = true;
      void measure(s).catch(() => {});
      s.probe = window.setInterval(ping, 1000);
      ping();
      this.update();
    };
    transport.onmessage = ({ data }: MessageEvent) => {
      if (!active()) return;
      if (data === "ready" && s.socket) return ready();
      if (!s.ready) return;
      if (typeof data === "string" && data === probe) {
        s.rtt = Math.round(performance.now() - sent);
        probe = "";
        return;
      }
      if (
        data instanceof ArrayBuffer &&
        !this.suspended &&
        (data.byteLength === 392 || (s.channel && data.byteLength === 776))
      )
        s.playout!.port.postMessage(data, [data]);
    };
    transport.onclose = () => {
      clearInterval(s.probe);
      if (!active()) return;
      s.failed = true;
      s.ready = false;
      this.update();
    };
    if (s.channel) {
      s.channel.onopen = ready;
      if (s.channel.readyState === "open") ready();
    }
  }
  canMeasure(s: Singer) {
    return (
      !!this.dsp &&
      !!s.ready &&
      !this.suspended &&
      !s.silenced &&
      !s.muted &&
      s.volume > 0 &&
      !this.muted &&
      this.volume > 0 &&
      !this.singers.some((v) => v.measuring)
    );
  }
  testLatency(s: Singer) {
    if (!this.canMeasure(s)) return;
    s.measuring = true;
    this.dsp!.port.postMessage({ test: s.slot });
    this.update();
  }
  mix(singer: Singer | null, volume: number, muted: boolean) {
    const gain = singer?.gain ?? this.master;
    if (singer) {
      singer.volume = volume;
      singer.silenced = muted;
    } else {
      this.volume = volume;
      this.muted = muted;
    }
    if (!singer && this.dsp) this.dsp.port.postMessage({ master: muted ? 0 : volume });
    else gain.gain.setTargetAtTime(muted ? 0 : volume, this.ctx.currentTime, 0.005);
    this.update();
  }
  async remove(s: Singer) {
    this.mix(s, s.volume, true);
    await this.send("remove", { uid: s.uid });
    const active = this.peers.get(s.uid);
    if (active) this.drop(active);
    this.update();
  }
  private drop(s: Singer) {
    this.peers.delete(s.uid);
    s.pc?.close();
    s.socket?.close();
    clearInterval(s.probe);
    s.channel?.close();
    s.playout?.port.postMessage("stop");
    s.playout?.disconnect();
    s.level.disconnect();
    s.gain.disconnect();
    this.dsp?.port.postMessage({ reset: s.slot });
  }
  private end() {
    if (this.ticket) void this.send("end").catch(() => {});
  }
  close = () => {
    if (this.closed) return;
    this.closed = true;
    window.removeEventListener("pagehide", this.close);
    clearTimeout(this.timer);
    for (const s of this.singers) this.drop(s);
    this.unsubscribe?.();
    this.clearReference();
    this.dsp?.disconnect();
    this.master.disconnect();
    void this.ctx.close();
    this.end();
  };
}
