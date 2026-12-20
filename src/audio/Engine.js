import { defaults, constraints, level, switches } from "./settings";
const media = navigator.mediaDevices;
const Context = window.AudioContext || window.webkitAudioContext;
function openContext() {
  // Request the smallest render buffer the implementation can offer.
  try {
    return new Context({ latencyHint: 0.001 });
  } catch {
    return new Context({ latencyHint: "interactive" });
  }
}
const errors = {
  OverconstrainedError:
    "Selected microphone unavailable. Choose System default in Audio settings.",
  NotAllowedError: "Allow microphone access in site settings and try again.",
  NotFoundError: "Connect a microphone and try again.",
  NotReadableError: "Microphone unavailable. Close other audio apps and retry.",
};

export function connect(c, source) {
  // One native gain and a memoryless soft ceiling. No lookahead or block processing.
  const gain = c.createGain(),
    ceiling = c.createWaveShaper();
  const curve = new Float32Array(4097);
  for (let i = 0; i < curve.length; i++) {
    const x = i / 2048 - 1;
    curve[i] =
      Math.abs(x) < 0.6
        ? x
        : Math.sign(x) * (0.6 + 0.25 * Math.tanh((Math.abs(x) - 0.6) / 0.25));
  }
  ceiling.curve = curve;
  gain.gain.value = 0;
  source.connect(gain).connect(ceiling).connect(c.destination);
  return {
    update(s) {
      if (s.muted || !level(s)) {
        gain.gain.cancelScheduledValues(c.currentTime);
        gain.gain.setValueAtTime(0, c.currentTime);
      } else gain.gain.setTargetAtTime(level(s), c.currentTime, 0.008);
    },
    dispose() {
      source.disconnect();
      gain.disconnect();
      ceiling.disconnect();
    },
  };
}
export class Engine {
  settings = defaults;
  emit = () => {};
  async start() {
    if (this.pending || this.session) return;
    if (!window.isSecureContext || !media?.getUserMedia || !Context)
      return this.emit(
        "off",
        "Use HTTPS or localhost in a browser with microphone support.",
      );
    const session = (this.session = {});
    this.pending = true;
    this.emit("waiting");
    try {
      const c = (session.context = openContext());
      if (c.state !== "running") await c.resume();
      if (this.session !== session) return;
      const request = constraints(this.settings, c.sampleRate);
      const stream = await media.getUserMedia({ audio: request });
      if (this.session !== session) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      session.stream = stream;
      const t = (session.track = stream.getAudioTracks()[0]);
      if (t.readyState === "ended" || c.state !== "running")
        throw Error("Audio interrupted. Tap Start Listening again.");
      const interrupt = () => {
        if (this.session === session)
          this.stop("Audio interrupted. Check your headphones and restart.");
      };
      t.onended = t.onmute = c.onsinkchange = interrupt;
      c.onstatechange = () => {
        if (c.state !== "running") interrupt();
      };
      media.addEventListener?.("devicechange", interrupt);
      session.interrupt = interrupt;
      session.graph = connect(c, c.createMediaStreamSource(stream));
      session.key = JSON.stringify(request);
      session.graph.update(this.settings);
      this.verify(session, request);
      this.apply(session);
    } catch (e) {
      if (this.session === session) this.stop(errors[e.name] || e.message);
    } finally {
      this.pending = false;
      if (!this.session && session.cancelled) this.emit("off");
    }
  }
  verify(session, request) {
    const actual = session.track.getSettings?.() || {};
    const missing = switches.filter(
      (k) => k in request && actual[k] !== request[k],
    );
    this.emit(
      "on",
      missing.length
        ? "Browser did not confirm " +
            missing
              .map((k) => k.replace(/([A-Z])/g, " $1").toLowerCase())
              .join(", ") +
            "."
        : "",
    );
  }
  update(settings) {
    this.settings = settings;
    const session = this.session;
    if (!session?.graph) return;
    session.graph.update(settings);
    this.apply(session);
  }
  async apply(session) {
    if (session.busy) return;
    session.busy = true;
    try {
      while (this.session === session) {
        const request = constraints(this.settings, session.context.sampleRate);
        const key = JSON.stringify(request);
        if (key === session.key) break;
        session.key = key;
        try {
          await session.track.applyConstraints(request);
          if (this.session === session) this.verify(session, request);
        } catch {
          if (this.session === session)
            this.emit(
              "on",
              "Your browser could not apply the processing change. Stop and restart to retry.",
            );
        }
      }
    } finally {
      session.busy = false;
    }
  }
  stop(message = "") {
    const s = this.session;
    this.session = null;
    if (!s) return;
    if (s.interrupt) media.removeEventListener?.("devicechange", s.interrupt);
    if (s.track) s.track.onmute = s.track.onended = null;
    s.graph?.dispose();
    s.stream?.getTracks().forEach((t) => t.stop());
    s.context?.close().catch(() => {});
    s.cancelled = this.pending && !message;
    this.emit(
      s.cancelled ? "cancelled" : "off",
      s.cancelled
        ? "Dismiss the browser permission prompt to continue."
        : message,
    );
  }
}
