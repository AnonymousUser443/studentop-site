/* Guest only. Never fetch desktop credentials, playback data or other singers' SDP. */
(() => {
  const el = (id) => document.getElementById(id);
  let current;
  el("code").value = location.hash.slice(1, 9).toUpperCase();
  async function send(action, session, extra = {}) {
    const result = await fetch("/__desktop/karaoke", {
      method: "POST",
      credentials: "omit",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, id: session.id, key: session.key, ...extra }),
      keepalive: action === "leave",
      signal: AbortSignal.timeout(7500),
    });
    const data = await result.json();
    if (!result.ok)
      throw Object.assign(new Error(data.error || "房间服务不可用"), {
        terminal: true,
        status: result.status,
      });
    return data;
  }
  function finish(session, message = "") {
    if (current !== session) return;
    current = null;
    clearTimeout(session.timer);
    clearTimeout(session.deadline);
    session.track?.stop();
    session.pc?.close();
    session.socket?.close();
    session.input?.disconnect();
    session.uplink?.disconnect();
    void session.context?.close();
    session.lock?.release().catch(() => {});
    if (session.key) void send("leave", session).catch(() => {});
    el("live").hidden = true;
    el("join").hidden = false;
    el("enter").disabled = false;
    el("enter").textContent = "加入房间";
    el("error").textContent = message;
  }
  function display(s) {
    if (current !== s) return;
    const ready =
      !s.switching &&
      (s.mode === "relay"
        ? s.relayReady
        : s.pc?.connectionState === "connected" && s.channel?.readyState === "open");
    const state = ready
      ? s.mode === "relay"
        ? "relay"
        : (s.path ?? (s.mode === "local" ? "local" : "direct"))
      : "pending";
    const link = el("link");
    if (link.dataset.state !== state) {
      link.dataset.state = state;
      const routes = {
        local: ["本地直连", "M3 9Q12 1 21 9", "M6 12.5Q12 7 18 12.5", "M9 16Q12 13 15 16", "M12 19v.6"],
        stun: ["打洞直连", "M9 4H4v16h5", "M15 4h5v16h-5", "M2 12h19m-4-4 4 4-4 4"],
        relay: [
          "服务器中转",
          "M6 17a4 4 0 0 1-1-8 7 7 0 0 1 14 1 4 4 0 0 1-1 7",
          "M9 20v-8l-2 2",
          "M15 12v8l2-2",
        ],
        direct: ["设备直连", "M9 14l6-6", "M12 6l2-2a5 5 0 0 1 7 7l-3 3", "M6 10l-3 3a5 5 0 0 0 7 7l3-3"],
        pending: ["正在连接", "M12 3a9 9 0 1 0 9 9", "M12 7v5l4 2"],
      };
      const [label, ...paths] = routes[state];
      const icon = link.querySelector("svg");
      icon.replaceChildren(
        ...paths.map((d, i) => {
          const path = document.createElementNS(icon.namespaceURI, "path");
          path.setAttribute("d", d);
          path.setAttribute("pathLength", "1");
          path.style.animationDelay = i * 0.13 + "s";
          return path;
        }),
      );
      el("route").textContent = label;
      el("route")
        .getAnimations()
        .forEach((anim) => {
          anim.cancel();
          anim.play();
        });
    }
    if (!ready) s.track.enabled = false;
    s.uplink?.port.postMessage({
      active: s.track.enabled,
      rate: s.mode === "relay" ? 24000 : 48000,
      backup: s.backup,
    });
    el("mic").disabled = !ready;
    el("mic").setAttribute("aria-pressed", String(s.track.enabled));
    el("toggle").textContent = !ready ? "连接中" : s.track.enabled ? "点击静音" : "点击开麦";
    el("status").textContent = !ready
      ? "正在连接大屏…"
      : s.track.enabled
        ? "正在向大屏发送人声"
        : "麦克风已静音";
  }
  async function keepAwake(s) {
    if (!navigator.wakeLock || document.hidden || (s.lock && !s.lock.released)) return;
    try {
      const lock = await navigator.wakeLock.request("screen");
      if (current === s) s.lock = lock;
      else await lock.release();
    } catch {
      /* optional */
    }
  }
  async function sync(s) {
    if (current !== s) return;
    if (s.switching || !s.key) return;
    if (s.busy) {
      s.changed = true;
      return;
    }
    clearTimeout(s.timer);
    s.busy = true;
    try {
      const { mode, answer } = await send("sync", s, {
        mode: s.mode,
        muted: !s.track.enabled,
        connected: s.mode === "relay" || !!s.pc?.remoteDescription,
      });
      if (current !== s) return;
      if (mode === s.mode && !s.switching && answer && s.pc && !s.pc.remoteDescription) {
        const pc = s.pc;
        try {
          await pc.setRemoteDescription({ type: "answer", sdp: answer });
        } catch {
          if (pc === s.pc) void advance(s);
        }
        if (current === s && pc === s.pc && s.channel?.readyState !== "open" && !s.switching)
          arm(s, s.mode === "local" ? 2600 : 4700);
      }
      s.failures = 0;
    } catch (e) {
      if (e.terminal) s.key = null;
      if (e.terminal || ++s.failures >= 3)
        return finish(s, e.terminal ? e.message : "连接已中断，请重新加入");
    } finally {
      s.busy = false;
    }
    if (current === s && !s.switching) {
      s.timer = setTimeout(
        () => sync(s),
        s.changed ? 0 : s.pc?.remoteDescription || s.mode === "relay" ? 1800 : 350,
      );
      s.changed = false;
    }
  }
  function arm(s, ms) {
    clearTimeout(s.deadline);
    s.deadline = setTimeout(() => void advance(s), ms);
  }
  async function negotiate(s) {
    s.backup = false;
    const pc = (s.pc = new RTCPeerConnection({
      iceServers: s.mode === "local" ? [] : s.stun.map((urls) => ({ urls })),
    }));
    const channel = (s.channel = pc.createDataChannel("tingchao-pcm", {
      ordered: false,
      maxRetransmits: 0,
    }));
    channel.onmessage = ({ data }) => respond(s, channel, data);
    channel.onopen = () => {
      if (current !== s || pc !== s.pc) return;
      clearTimeout(s.deadline);
      display(s);
    };
    channel.onclose = () => {
      if (current !== s || pc !== s.pc || !s.key) return;
      // Check whether the host removed us before negotiating another path.
      display(s);
      arm(s, 900);
      void sync(s);
    };
    pc.onconnectionstatechange = () => {
      if (current !== s || pc !== s.pc || s.switching || !s.key) return;
      display(s);
      if (pc.connectionState === "connected" && channel.readyState === "open") clearTimeout(s.deadline);
      if (pc.connectionState === "failed") void advance(s);
      if (pc.connectionState === "disconnected") {
        arm(s, 2500);
        void sync(s);
      }
    };
    await pc.setLocalDescription(await pc.createOffer());
    if (pc.iceGatheringState !== "complete")
      await new Promise((resolve) => {
        const timeout = setTimeout(resolve, s.mode === "local" ? 1500 : 3500);
        pc.onicegatheringstatechange = () => {
          if (pc.iceGatheringState === "complete") {
            clearTimeout(timeout);
            resolve();
          }
        };
      });
    return pc.localDescription.sdp;
  }
  function respond(s, transport, data) {
    if (current === s && transport === s.channel && data === "pcm-red1") {
      if (!s.backup) {
        s.backup = true;
        display(s);
      }
      return;
    }
    if (current !== s || typeof data !== "string" || !/^p\d{1,9},-?\d{1,5}(?:,(?:local|stun))?$/.test(data))
      return;
    transport.send(data);
    const rtt = Number(data.split(",")[1]);
    el("latency").textContent = (rtt === 0 ? "<1" : rtt > 0 ? rtt : "—") + " ms";
    const path = data.split(",")[2];
    if (path && s.mode !== "relay" && path !== s.path) {
      s.path = path;
      display(s);
    }
  }
  async function captureAudio(s) {
    const ctx = s.context;
    if (!ctx?.audioWorklet) throw Error("浏览器不支持低延迟采集");
    void ctx.resume().catch(() => {});
    await ctx.audioWorklet.addModule("/assets/js/tingchao-uplink.js");
    if (current !== s) return;
    const capture = (s.uplink = new AudioWorkletNode(ctx, "tingchao-uplink", {
      channelCount: 1,
      channelCountMode: "explicit",
    }));
    capture.onprocessorerror = () => finish(s, "音频采集已停止，请重新加入");
    s.input = ctx.createMediaStreamSource(s.stream);
    s.input.connect(capture).connect(ctx.destination);
    capture.port.onmessage = ({ data }) => {
      if (current !== s || !s.track.enabled || s.switching) return;
      const transport = s.mode === "relay" ? s.socket : s.channel;
      const ready =
        s.mode === "relay" ? s.relayReady && transport?.readyState === 1 : transport?.readyState === "open";
      if (!ready) return;
      const relay = s.mode === "relay";
      const queued = transport.bufferedAmount;
      // Browser callbacks may arrive in a single 10–20 ms burst. Shed the
      // redundant copy first, retaining a small, bounded send queue.
      if (queued >= (relay ? 4 * 392 : 6 * 392)) return;
      // Drop samples held by a stalled UI thread instead of replaying them.
      const stamp = new Uint32Array(data, 0, 2)[1];
      if (ctx.currentTime * 1000 - stamp > (relay ? 32 : 24)) return;
      if (data.byteLength === 776 && (relay || queued >= 2 * 392))
        transport.send(new Uint8Array(data, 0, 392));
      else transport.send(data);
    };
  }
  function relay(s) {
    const endpoint = new URL("/__desktop/karaoke/audio", location.href);
    endpoint.protocol = location.protocol === "https:" ? "wss:" : "ws:";
    const ws = (s.socket = new WebSocket(endpoint));
    ws.onopen = () => ws.send(JSON.stringify({ id: s.id, key: s.key }));
    ws.onmessage = ({ data }) => {
      if (current !== s) return;
      if (data !== "ready") return respond(s, ws, data);
      s.relayReady = true;
      clearTimeout(s.deadline);
      display(s);
    };
    ws.onclose = ({ code }) => {
      if (code === 4001) s.key = null;
      finish(s, "中转已断开或麦位已释放，请重新加入");
    };
  }
  async function advance(s) {
    if (current !== s || s.switching) return;
    if (s.mode === "relay") return finish(s, "中转连接超时，请检查房间服务");
    clearTimeout(s.deadline);
    clearTimeout(s.timer);
    s.switching = true;
    s.track.enabled = false;
    s.pc.onconnectionstatechange = null;
    s.pc.close();
    s.pc = null;
    s.channel = null;
    s.path = null;
    el("latency").textContent = "— ms";
    const previous = s.mode;
    s.mode = previous === "local" ? "stun" : "relay";
    display(s);
    try {
      // An intentional host shutdown can also fire an ICE failure. Check
      // the lease before sending a new offer or contacting a STUN service.
      await send("sync", s, { mode: previous, muted: true, connected: true });
      if (current !== s) return;
      const offer = s.mode === "stun" ? await negotiate(s) : undefined;
      if (current !== s) return;
      await send("retry", s, { mode: s.mode, offer });
      if (current !== s) return;
      s.switching = false;
      arm(s, 11500);
      void sync(s);
      if (s.mode === "relay") await relay(s);
    } catch (e) {
      if (e.status === 403 && current === s) s.key = null;
      finish(s, e.terminal ? e.message : "无法切换连接，请检查网络后重新加入");
    }
  }
  el("join").onsubmit = async (event) => {
    event.preventDefault();
    if (current) return;
    const id = el("code").value.trim().toUpperCase(),
      name = el("name").value.trim();
    const error = el("error");
    if (!isSecureContext || !navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection)
      return (error.textContent = "请用支持麦克风的系统浏览器打开受信任的 HTTPS 邀请链接。");
    if (!name || !/^[A-Z2-9]{8}$/.test(id)) return (error.textContent = "请填写房间码和昵称。");
    const s = (current = { id, failures: 0, mode: "local" });
    // Start the audio clock inside the user gesture.
    try {
      s.context = new AudioContext({ latencyHint: "interactive" });
      void s.context.resume().catch(() => {});
    } catch {
      return finish(s, "请使用支持低延迟音频的浏览器");
    }
    error.textContent = "";
    el("enter").disabled = true;
    el("enter").textContent = "正在接入麦克风…";
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: false,
        audio: {
          channelCount: 1,
          latency: { ideal: 0 },
          echoCancellation: el("aec").checked,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      const [track] = stream.getAudioTracks();
      track.enabled = false;
      if (current !== s) {
        track.stop();
        return;
      }
      s.track = track;
      track.onended = () => finish(s, "麦克风被系统停用，请重新加入");
      s.stream = stream;
      await captureAudio(s);
      if (current !== s) return;
      el("latency").textContent = "— ms";
      const offer = await negotiate(s);
      if (current !== s) return;
      const { key, stun } = await send("join", s, { name, offer });
      s.key = key;
      s.stun = stun;
      if (current !== s) {
        void send("leave", s).catch(() => {});
        return;
      }
      el("join").hidden = true;
      el("live").hidden = false;
      el("identity").textContent = name + "  ·  " + id;
      arm(s, 8500);
      display(s);
      void keepAwake(s);
      void sync(s);
    } catch (e) {
      finish(
        s,
        e.terminal
          ? e.message
          : e.name === "NotAllowedError"
            ? "麦克风权限未开启。请检查浏览器授权和 HTTPS 证书。"
            : e.name === "NotFoundError"
              ? "没有找到麦克风。"
              : "无法接入，请检查网络和麦克风是否被占用。",
      );
    }
  };
  el("mic").onclick = () => {
    const s = current;
    if (!s || el("mic").disabled || document.hidden) return;
    if (!s.track.enabled) void s.context.resume().catch(() => finish(s, "请重新连接麦克风"));
    s.track.enabled = !s.track.enabled;
    display(s);
    void sync(s);
  };
  el("leave").onclick = () => {
    if (current) finish(current);
  };
  addEventListener("pagehide", () => {
    if (current) finish(current);
  });
  document.addEventListener("visibilitychange", () => {
    const s = current;
    if (!s?.key) return;
    if (document.hidden) {
      s.track.enabled = false;
      display(s);
      void sync(s);
    } else void keepAwake(s);
  });
})();
