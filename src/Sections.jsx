import {
  BookOpen,
  ShieldCheck,
  ArrowUpRight,
  AudioLines,
  Code2,
  LockKeyhole,
  Activity,
} from "lucide-react";
const pages = {
  home: "Home",
  about: "About",
  guide: "User Guide",
  developer: "Developer",
};
export function currentPage() {
  const slug = location.hash.slice(1);
  return Object.hasOwn(pages, slug) ? slug : "home";
}
export function Navigation({ page }) {
  return (
    <nav aria-label="Main">
      {Object.entries(pages).map(([key, title]) => (
        <a
          key={key}
          href={"#" + key}
          aria-current={page === key ? "page" : undefined}
        >
          {title}
        </a>
      ))}
    </nav>
  );
}
const steps = [
  [
    "Connect headphones",
    "Plug in wired headphones or pair your earbuds. Turn your device volume down before listening.",
  ],
  [
    "Allow microphone access",
    "On Home, choose Start Listening. Select Allow when your browser asks to use the microphone.",
  ],
  [
    "Adjust microphone gain",
    "Speak normally and move Microphone Gain a little at a time. Lower it if speech sounds distorted.",
  ],
  [
    "Set output volume",
    "Raise Output Volume until nearby voices sound comfortable. Your device’s volume buttons control overall playback.",
  ],
  [
    "Fine-tune the sound",
    "Open Audio settings. Try Noise Suppression for steady hum, Echo Cancellation for playback leakage, or Auto Gain Control for changing voice levels. Leave them off for the shortest delay.",
  ],
  [
    "Mute or stop",
    "The speaker button silences playback while the mic stays on. Choose Stop Listening to release the microphone.",
  ],
];
function Guide() {
  return (
    <>
      <section className="info">
        <h2>
          <BookOpen />
          How to use
        </h2>
        <ol>
          {steps.map(([title, body]) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{body}</p>
            </li>
          ))}
        </ol>
        <aside>
          <h3>
            <ShieldCheck size={19} />
            Hearing safety
          </h3>
          <p>
            Start low and take breaks. If you hear whistling, stop immediately
            and check your headphones. Volume percentages cannot measure
            loudness at your ear.
          </p>
        </aside>
        <a className="resource" href="#home">
          Go to listening controls <ArrowUpRight size={18} />
        </a>
      </section>
    </>
  );
}
function About({ session }) {
  const c = session?.context;
  const settings = session?.track?.getSettings?.() || {};
  const ms = (n) =>
    Number.isFinite(n) ? (1000 * n).toFixed(1) + " ms" : "Unavailable";
  const rows = [
    ["Sample rate", c ? c.sampleRate.toLocaleString() + " Hz" : "Idle"],
    ["Microphone latency", ms(settings.latency)],
    ["Base latency", ms(c?.baseLatency)],
    ["Output latency", ms(c?.outputLatency)],
  ];
  return (
    <section className="info">
      <h2>
        <AudioLines />
        About the app
      </h2>
      <p>
        Ambient Sound Assistant sends nearby sounds from your microphone to your
        headphones. Adjust how clearly you hear the room without removing your
        earbuds.
      </p>
      <p>
        This assistive listening tool is not a certified hearing aid or medical
        device.
      </p>
      <h3>
        <LockKeyhole size={18} />
        Privacy
      </h3>
      <p>
        Audio stays on this device. The app never records or uploads your
        microphone audio. It saves your theme and caches app files for offline
        use.
      </p>
      <h3>
        <Activity size={18} />
        Technical details
      </h3>
      <p>
        Web Audio adjusts the signal level and limits digital peaks.{" "}
        {c
          ? "These values come from your browser."
          : "Start listening on Home and return here to see browser estimates."}
      </p>
      <dl>
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <p>
        These values exclude parts of the audio path. Actual end-to-end delay is
        unmeasured. For less delay, try wired headphones with your device’s
        built-in microphone.
      </p>
    </section>
  );
}
const portfolio = "https://arpandutta.vercel.app/";
export function PortfolioBadge() {
  return (
    <a
      className="portfolioBadge"
      href={portfolio}
      aria-label="View Arpan Dutta’s portfolio (opens in a new tab)"
      target="_blank"
      rel="noopener noreferrer"
    >
      <span>
        View portfolio <ArrowUpRight size={16} />
      </span>
      <b>
        <img src="./AD_logo.png" width="52" height="52" alt="AD" />
      </b>
    </a>
  );
}
function Developer() {
  return (
    <section className="info">
      <h2>
        <Code2 />
        Developer details
      </h2>
      <div className="profile">
        <img src="./AD_logo.png" alt="" width="54" height="54" />
        <div>
          <h3>Arpan Dutta</h3>
          <p>Creator of Ambient Sound Assistant</p>
        </div>
      </div>
      <a
        className="resource"
        href={portfolio}
        target="_blank"
        rel="noopener noreferrer"
      >
        arpandutta.vercel.app <ArrowUpRight size={18} />
      </a>
    </section>
  );
}
export function Sections({ page, session }) {
  if (page === "about") return <About session={session} />;
  if (page === "guide") return <Guide />;
  return <Developer />;
}
