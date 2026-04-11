"use client";

import { useState, useEffect, useCallback } from "react";
import Confetti from "react-dom-confetti";
import Image from "next/image";

type Figure = {
  image: string;
  top: number;
  left: number;
  size: number;
  animationDuration: string;
  flipped?: boolean;
};

type TequilaTimerProps = { audioContext: AudioContext | null };

// ── Timer ─────────────────────────────────────────────────────────────────────

const TequilaTimer = ({ audioContext }: TequilaTimerProps) => {
  const [timeLeft, setTimeLeft]           = useState(0);
  const [settingsOpen, setSettingsOpen]   = useState(false);
  const [intervalsPerHour, setIntervalsPerHour] = useState(6);
  const [nextTarget, setNextTarget]       = useState(0);
  const [showZero, setShowZero]           = useState(false);
  const [audioTriggered, setAudioTriggered] = useState(false);
  const [figures, setFigures]             = useState<Figure[]>([]);
  const [audioBuffer, setAudioBuffer]     = useState<AudioBuffer | null>(null);

  const confettiConfig = {
    spread: 360, startVelocity: 30, elementCount: 150,
    dragFriction: 0.12, duration: 10000,
    colors: ["#c9a84c", "#e8d48b", "#fff7d6", "#8b6914", "#fffbea"],
  };

  useEffect(() => {
    if (showZero) {
      setFigures(Array.from({ length: Math.floor(Math.random() * 10) + 20 }, () => ({
        image: "/figures/figure1.png",
        top: Math.random() * 20 + 70,
        left: Math.random() * 100,
        size: 8 + Math.random() * 8,
        animationDuration: `${0.3 + Math.random() * 0.3}s`,
        flipped: Math.random() < 0.5,
      })));
    } else {
      setFigures([]);
    }
  }, [showZero]);

  useEffect(() => {
    if (!audioContext) return;
    fetch("/tequila.mp3")
      .then(r => r.arrayBuffer())
      .then(buf => audioContext.decodeAudioData(buf))
      .then(setAudioBuffer)
      .catch(console.error);
  }, [audioContext]);

  const playAlert = useCallback(() => {
    if (!audioContext || !audioBuffer) return;
    const src  = audioContext.createBufferSource();
    const gain = audioContext.createGain();
    src.buffer = audioBuffer;
    src.connect(gain);
    gain.connect(audioContext.destination);
    const t = audioContext.currentTime;
    src.start(0);
    gain.gain.setValueAtTime(1, t);
    gain.gain.setValueAtTime(1, t + 55);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 60);
    src.stop(t + 60);
    setAudioTriggered(true);
  }, [audioContext, audioBuffer]);

  const calcNext = useCallback(() => {
    const now = Date.now();
    const ms  = (60 * 60 * 1000) / intervalsPerHour;
    return Math.ceil(now / ms) * ms;
  }, [intervalsPerHour]);

  useEffect(() => {
    if (!audioBuffer) return;
    const target = calcNext();
    setNextTarget(target);
    const tick = () => {
      const rem = Math.floor((target - Date.now()) / 1000);
      if (rem === 52 && !audioTriggered) playAlert();
      if (rem < 52) setAudioTriggered(false);
      if (rem <= 0) {
        setShowZero(true);
        setTimeout(() => { setNextTarget(calcNext()); setShowZero(false); setAudioTriggered(false); }, 10000);
      } else {
        setTimeLeft(rem);
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [nextTarget, calcNext, playAlert, audioTriggered, audioBuffer]);

  const fmt = (s: number) => {
    if (showZero) return "00:00";
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  };

  const isCritical = timeLeft <= 60;

  return (
    <div className="page-timer">
      <button className="settings-btn" onClick={() => setSettingsOpen(o => !o)} title="Innstillinger">⚙</button>

      {settingsOpen && (
        <div className="settings-panel">
          <label>
            <span style={{ color: "rgba(201,168,76,0.5)" }}>Shots / time</span>
            <div className="counter-group">
              <button className="counter-btn" onClick={() => setIntervalsPerHour(n => Math.max(1, n - 1))}>−</button>
              <div className="counter-val">{intervalsPerHour}</div>
              <button className="counter-btn" onClick={() => setIntervalsPerHour(n => Math.min(60, n + 1))}>+</button>
            </div>
          </label>
        </div>
      )}

      {!audioBuffer ? (
        <p className="timer-loading">Calibrating…</p>
      ) : (
        <>
          <div className="timer-divider" />
          <div className={`timer-face${isCritical ? " critical" : ""}${showZero ? " zero" : ""}`}>
            {fmt(showZero ? 0 : timeLeft)}
          </div>
          <div className="timer-divider" />

          <Confetti active={showZero} config={confettiConfig} />

          {showZero  && <p className="timer-tequila">¡ Tequila !</p>}
          {isCritical && !showZero && <p className="timer-critical-label">Gjør klar shots</p>}

          {showZero && (
            <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 50 }}>
              {figures.map((f, i) => (
                <Image key={i} src={f.image} alt="" width={f.size * 100} height={f.size * 100}
                  className={f.flipped ? "fig-flipped" : "fig-normal"}
                  style={{ position: "absolute", top: `${f.top}%`, left: `${f.left}%`, width: `${f.size}rem`, height: `${f.size}rem`, animationDuration: f.animationDuration }}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

// ── Sigil ─────────────────────────────────────────────────────────────────────

const Sigil = ({ onClick }: { onClick: () => void }) => (
  <button className="sigil-btn" onClick={onClick} title="A.A.">
    <svg width="80" height="80" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="40" cy="40" r="37" stroke="#c9a84c" strokeWidth="0.7" strokeDasharray="3 4" opacity="0.5" />
      <circle cx="40" cy="40" r="28" stroke="#c9a84c" strokeWidth="0.5" opacity="0.3" />
      <polygon points="40,12 52,32 28,32" fill="none" stroke="#c9a84c" strokeWidth="0.8" opacity="0.7" />
      <polygon points="40,68 52,48 28,48" fill="none" stroke="#c9a84c" strokeWidth="0.8" opacity="0.7" />
      <circle cx="40" cy="40" r="2.5" fill="#c9a84c" opacity="0.5" />
      {[0, 60, 120, 180, 240, 300].map((angle, i) => {
        const rad = (angle * Math.PI) / 180;
        return <line key={i}
          x1={40 + 32 * Math.sin(rad)} y1={40 - 32 * Math.cos(rad)}
          x2={40 + 36 * Math.sin(rad)} y2={40 - 36 * Math.cos(rad)}
          stroke="#c9a84c" strokeWidth="1" opacity="0.4" />;
      })}
      <text x="40" y="43" textAnchor="middle" fontSize="8" fill="#c9a84c" opacity="0.6"
        fontFamily="'Cormorant SC', Georgia, serif" letterSpacing="2">A.A.</text>
    </svg>
  </button>
);

// ── Events ────────────────────────────────────────────────────────────────────

const EVENTS = [
  { date: "23. feb 2022", title: "Den første kvelden", desc: "4 deltagere, 3 flasker tequila og en drøm.", dim: false },
  { date: "4. mar 2023",  title: "God nummer to",      desc: "Ukjent antall deltagere. Lite som huskes.", dim: false },
  { date: "26. apr 2024", title: "Sliten kjellergjeng", desc: "Stappet inn i en kjeller. Fastslått som en tradisjon.", dim: false },
  { date: "19. apr 2025", title: "Alt som går ned",           desc: "Ny rekord ble satt i tidligste leggetid. Tre timer ble brukt på å vaske badet", dim: false },
  { date: "11. apr 2026", title: "Den femte",            desc: "", dim: true },
];

// ── Landing ───────────────────────────────────────────────────────────────────

const LandingPage = ({ onNavigate }: { onNavigate: () => void }) => (
  <div className="page-landing">
    <header className="landing-header">
      <p className="landing-eyebrow">Den femte årlige</p>
      <h1 className="landing-title">Agave<em>aften</em></h1>
      <p className="landing-year">MMXXVI</p>
    </header>

    <div className="ornament">
      <div className="ornament-line ornament-line-l" />
      <div className="ornament-diamond" />
      <div className="ornament-line ornament-line-r" />
    </div>

    <p className="landing-intro">
      For femte år på rad samles en gjeng tullinger for en rolig kveld med
      tequilasmaking
    </p>

    <section className="timeline-section">
      <p className="timeline-heading">Annaler</p>
      <div className="timeline-grid">
        {EVENTS.map((e, i) => (
          <div key={i} className={`event-cell${e.dim ? " dim" : ""}`}>
            <p className="event-number">No. {String(i + 1).padStart(2, "0")}</p>
            <p className="event-date">{e.date}</p>
            <p className="event-title">{e.title}</p>
            <p className="event-desc">{e.desc}</p>
          </div>
        ))}
      </div>
    </section>

    <div className="sigil-section">
      <Sigil onClick={onNavigate} />
      <p className="sigil-caption">Agaveaften · Privat</p>
    </div>
  </div>
);

// ── App ───────────────────────────────────────────────────────────────────────

export default function App() {
  const [page, setPage]               = useState<"home" | "timer">("home");
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);

  const goToTimer = () => {
    setAudioContext(new AudioContext());
    setPage("timer");
  };

  return (
    <div>
      {page === "timer" && (
        <button className="back-btn" onClick={() => setPage("home")}>← Tilbake</button>
      )}
      {page === "home" ? <LandingPage onNavigate={goToTimer} /> : <TequilaTimer audioContext={audioContext} />}
    </div>
  );
}