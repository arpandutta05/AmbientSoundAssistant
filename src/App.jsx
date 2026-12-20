import { currentPage, Navigation, Sections, PortfolioBadge } from "./Sections";
import { useRef, useState, useEffect } from "react";
import {
  Headphones,
  Sun,
  Moon,
  Mic,
  VolumeX,
  ChevronDown,
  Volume2,
  SlidersHorizontal,
  Shield,
  AudioLines,
  Volume1,
  Play,
  Square,
} from "lucide-react";
import { Engine } from "./audio/Engine";
import { defaults, supported } from "./audio/settings";
import "./App.css";
const sliders = [
  ["gain", Mic, "Microphone Gain"],
  ["volume", Volume2, "Output Volume"],
];
const options = [
  [
    "echoCancellation",
    Shield,
    "Echo Cancellation",
    "Reduce sound leaking back into the microphone.",
  ],
  [
    "noiseSuppression",
    AudioLines,
    "Noise Suppression",
    "Soften steady background noise and hum.",
  ],
  [
    "autoGainControl",
    Volume1,
    "Auto Gain Control",
    "Adjust microphone levels automatically.",
  ],
];
export default function App() {
  const ref = useRef();
  if (!ref.current) ref.current = new Engine();
  const engine = ref.current;
  const [s, save] = useState(defaults);
  const [{ state, message }, report] = useState({ state: "off" });
  const [light, setLight] = useState(() => {
    try {
      return localStorage.getItem("theme") === "light";
    } catch {
      return false;
    }
  });
  useEffect(() => {
    const theme = light ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    document.querySelector("meta[name=theme-color]").content = light
      ? "#f4f6fb"
      : "#000000";
    try {
      localStorage.setItem("theme", theme);
    } catch {
      /* Private browsing */
    }
  }, [light]);
  useEffect(() => {
    engine.emit = (state, message) => report({ state, message });
    const leave = () => engine.stop();
    window.addEventListener("pagehide", leave);
    return () => {
      window.removeEventListener("pagehide", leave);
      engine.emit = () => {};
      engine.stop();
    };
  }, [engine]);
  function change(key, value) {
    const next = { ...engine.settings, [key]: value };
    engine.update(next);
    save(next);
  }
  const active = state === "on",
    waiting = state === "waiting",
    silent = !s.gain || !s.volume;
  const [devices, list] = useState([]);
  useEffect(() => {
    let valid = true;
    navigator.mediaDevices
      ?.enumerateDevices?.()
      .then((all) => {
        if (valid)
          list(
            all.filter(
              (d) =>
                d.kind === "audioinput" &&
                d.deviceId &&
                d.deviceId !== "default",
            ),
          );
      })
      .catch(() => {});
    return () => {
      valid = false;
    };
  }, [active]);
  const [page, setPage] = useState(currentPage);
  useEffect(() => {
    function navigate() {
      setPage(currentPage());
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);
  const session = engine.session;
  const latency = (value) =>
    Number.isFinite(value) ? (value * 1000).toFixed(1) + " ms" : "Unavailable";
  const Theme = light ? Moon : Sun,
    Sound = s.muted ? VolumeX : Volume2,
    Action = active || waiting ? Square : Play;
  return (
    <main>
      <header>
        <AudioLines size={27} />
        <h1>Ambient Sound Assistant</h1>
        <button
          className="theme"
          aria-label={light ? "Dark mode" : "Light mode"}
          onClick={() => setLight(!light)}
        >
          <Theme size={19} />
        </button>
      </header>
      <Navigation page={page} />
      {page !== "home" && (
        <>
          {(active || waiting) && (
            <div className="monitorBar">
              <b role="status">
                {waiting
                  ? "Connecting…"
                  : silent || s.muted
                    ? "Muted · Mic on"
                    : "Listening"}
              </b>
              <button onClick={() => engine.stop()}>
                <Square size={14} fill="currentColor" />
                {waiting ? "Cancel" : "Stop Listening"}
              </button>
            </div>
          )}
          {message && <p role="alert">{message}</p>}
          <Sections page={page} session={active ? session : null} />
        </>
      )}
      <section hidden={page !== "home"} aria-label="Listening controls">
        <div className="hero">
          <div className="art" aria-hidden="true">
            <svg viewBox="0 -24 660 205" preserveAspectRatio="none">
              {Array.from({ length: 29 }, (_, i) => (
                <path
                  key={i}
                  d={`M-10 ${80 + i * 0.4} C 120 ${-100 + i * 10}, 150 ${230 - i * 8}, 330 85 S 530 ${-100 + i * 11},670 86`}
                />
              ))}
            </svg>
            <div className="orb">
              <Headphones size={44} strokeWidth={1.55} />
            </div>
          </div>
          <div className="status" role="status">
            {active
              ? silent || s.muted
                ? "Muted · Mic on"
                : "Listening"
              : waiting
                ? "Connecting…"
                : "Ready to listen"}
          </div>
          <p>
            {active
              ? session?.track?.label || "Microphone active"
              : "Connect headphones and start at a low volume."}
          </p>
          <div className="actions">
            <button
              className="start"
              disabled={state === "cancelled"}
              onClick={() =>
                active || waiting ? engine.stop() : engine.start()
              }
            >
              <Action size={18} fill="currentColor" />
              {active
                ? "Stop Listening"
                : waiting
                  ? "Cancel"
                  : "Start Listening"}
            </button>
            <button
              className="mute"
              title={s.muted ? "Unmute" : "Mute"}
              aria-label={s.muted ? "Unmute" : "Mute"}
              aria-pressed={s.muted}
              onClick={() => change("muted", !s.muted)}
            >
              <Sound size={21} />
            </button>
          </div>
          {message && <p role="alert">{message}</p>}
        </div>
        <div className="sliders">
          {sliders.map(([key, Icon, title]) => (
            <label key={key}>
              <strong>
                <Icon size={19} />
                {title}
                <span>{s[key]}%</span>
              </strong>
              <input
                type="range"
                aria-label={title}
                aria-valuetext={s[key] + "%"}
                value={s[key]}
                style={{ "--fill": s[key] + "%" }}
                onChange={(e) => change(key, +e.target.value)}
              />
            </label>
          ))}
        </div>
        <details>
          <summary>
            <SlidersHorizontal size={19} />
            Audio settings
            <ChevronDown size={19} />
          </summary>
          <label className="device">
            Microphone
            <select
              value={s.input}
              disabled={waiting}
              onChange={(e) => {
                engine.stop("Microphone changed. Start listening again.");
                change("input", e.target.value);
              }}
            >
              <option value="">System default</option>
              {devices.map((d, i) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label || "Microphone " + (i + 1)}
                </option>
              ))}
            </select>
          </label>
          <small>
            For less delay, try wired headphones with the laptop mic and effects
            off. Speakers can feed sound back into the mic. If you hear a
            repeating echo, stop listening and connect headphones.
          </small>
          {options.map(([key, Icon, title, description]) => (
            <label className="option" key={key}>
              <Icon size={18} />
              <div>
                {title}
                <small>
                  {supported[key]
                    ? description
                    : "Unavailable in this browser."}
                </small>
              </div>
              <input
                type="checkbox"
                role="switch"
                aria-label={title}
                checked={s[key]}
                disabled={!supported[key]}
                onChange={(e) => change(key, e.target.checked)}
              />
            </label>
          ))}
          {active && (
            <small>
              Browser estimates · Capture{" "}
              {latency(session?.track?.getSettings?.().latency)} · Base{" "}
              {latency(session?.context.baseLatency)} · Output{" "}
              {latency(session?.context.outputLatency)}. Actual round-trip delay
              is unmeasured.
            </small>
          )}
        </details>
      </section>
      <footer>
        © {new Date().getFullYear()} Arpan Dutta. All rights reserved.
      </footer>
      <PortfolioBadge />
    </main>
  );
}
