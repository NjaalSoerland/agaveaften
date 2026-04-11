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
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-bg-timer bg-timer-glow [background-repeat:no-repeat]">
      <button
        type="button"
        className="absolute right-8 top-8 flex size-10 cursor-pointer items-center justify-center rounded-full border border-gold/25 text-lg text-gold/40 transition-all duration-300 hover:border-gold/50 hover:bg-gold/[0.05] hover:text-gold"
        onClick={() => setSettingsOpen(o => !o)}
        title="Innstillinger"
      >
        ⚙
      </button>

      {settingsOpen && (
        <div className="absolute right-8 top-[5.5rem] rounded border border-gold/20 bg-settings p-6 font-serif text-base tracking-wide text-gold shadow-[0_20px_60px_rgba(0,0,0,0.8)]">
          <label className="flex items-center gap-4">
            <span className="text-gold/50">Shots / time</span>
            <div className="flex items-center">
              <button
                type="button"
                className="flex size-8 cursor-pointer items-center justify-center rounded-l-sm border border-r-0 border-gold/25 bg-gold/[0.06] text-base text-gold transition-colors duration-200 hover:bg-gold/[0.14]"
                onClick={() => setIntervalsPerHour(n => Math.max(1, n - 1))}
              >
                −
              </button>
              <div className="w-10 border-y border-gold/25 py-0.5 text-center font-semibold">
                {intervalsPerHour}
              </div>
              <button
                type="button"
                className="flex size-8 cursor-pointer items-center justify-center rounded-r-sm border border-l-0 border-gold/25 bg-gold/[0.06] text-base text-gold transition-colors duration-200 hover:bg-gold/[0.14]"
                onClick={() => setIntervalsPerHour(n => Math.min(60, n + 1))}
              >
                +
              </button>
            </div>
          </label>
        </div>
      )}

      {!audioBuffer ? (
        <p className="font-sc text-sm uppercase tracking-[0.4em] text-gold/35 animate-loading-pulse">
          Calibrating…
        </p>
      ) : (
        <>
          <div className="mx-auto my-6 h-px w-[120px] bg-linear-to-r from-transparent via-gold/40 to-transparent" />
          <div
            className={`font-serif font-light tracking-[0.1em] text-gold transition-all duration-300 [text-shadow:0_0_60px_rgba(201,168,76,0.35),0_0_120px_rgba(201,168,76,0.2),0_0_180px_rgba(201,168,76,0.08)] ${
              showZero
                ? "animate-zero-flare text-timer-zero"
                : isCritical
                  ? "text-timer animate-critical-pulse"
                  : "text-timer"
            }`}
          >
            {fmt(showZero ? 0 : timeLeft)}
          </div>
          <div className="mx-auto my-6 h-px w-[120px] bg-linear-to-r from-transparent via-gold/40 to-transparent" />

          <Confetti active={showZero} config={confettiConfig} />

          {showZero && (
            <p className="mt-4 animate-fade-slide-up font-serif text-[clamp(1.5rem,5vw,3rem)] uppercase tracking-[0.3em] text-gold">
              ¡ Tequila !
            </p>
          )}
          {isCritical && !showZero && (
            <p className="mt-8 animate-critical-pulse font-sc text-sm uppercase tracking-[0.4em] text-gold/50">
              Gjør klar shots
            </p>
          )}

          {showZero && (
            <div className="pointer-events-none fixed inset-0 z-50">
              {figures.map((f, i) => (
                <Image
                  key={i}
                  src={f.image}
                  alt=""
                  width={f.size * 100}
                  height={f.size * 100}
                  className={f.flipped ? "animate-shake-flipped" : "animate-shake-normal"}
                  style={{
                    position: "absolute",
                    top: `${f.top}%`,
                    left: `${f.left}%`,
                    width: `${f.size}rem`,
                    height: `${f.size}rem`,
                    animationDuration: f.animationDuration,
                  }}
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
  <button
    type="button"
    className="mx-auto mb-3 block cursor-pointer border-none bg-transparent p-0 opacity-55 transition-all duration-500 hover:rotate-[18deg] hover:scale-110 hover:opacity-100"
    onClick={onClick}
  >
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
      <text x="41" y="43" textAnchor="middle" fontSize="8" fill="#c9a84c" opacity="0.6"
        fontFamily="'Cormorant SC', Georgia, serif" letterSpacing="2">A A</text>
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
  <div className="flex min-h-screen flex-col items-center bg-bg bg-landing px-8 pb-24 pt-28">
    <header className="mb-16 text-center">
      <p className="mb-6 font-sc text-[0.7rem] uppercase tracking-[0.5em] text-gold/45">
        Den femte årlige
      </p>
      <h1 className="m-0 font-serif text-[clamp(3.5rem,10vw,7rem)] font-light leading-none tracking-[0.05em] text-gold [text-shadow:0_0_80px_rgba(201,168,76,0.15)] [&_em]:text-gold/80 [&_em]:italic">
        Agave<em>aften</em>
      </h1>
      <p className="mt-4 font-sc text-base tracking-[0.3em] text-gold/40">MMXXVI</p>
    </header>

    <div className="mb-14 flex items-center gap-4">
      <div className="h-px w-[60px] bg-linear-to-r from-transparent to-gold/40" />
      <div className="size-1.5 rotate-45 bg-gold/40" />
      <div className="h-px w-[60px] bg-linear-to-r from-gold/40 to-transparent" />
    </div>

    <p className="mb-24 max-w-[560px] text-center font-serif text-xl italic leading-[1.85] text-text/65 sm:text-[1.4rem]">
      For femte år på rad samles en gjeng tullinger for en rolig kveld med tequilasmaking
    </p>

    <section className="mb-24 w-[70%] max-[900px]:w-full">
      <p className="mb-12 text-center font-sc text-[0.65rem] uppercase tracking-[0.5em] text-gold/35">
        Annaler
      </p>
      <div className="grid grid-cols-5 gap-8 max-[860px]:grid-cols-3 max-[540px]:grid-cols-2">
        {EVENTS.map((e, i) => (
          <div
            key={i}
            className={`bg-bg-card px-7 py-8 transition-colors duration-300 hover:bg-gold/[0.04] ${e.dim ? "opacity-45" : ""}`}
          >
            <p className="mb-3 font-sc text-[0.6rem] tracking-[0.35em] text-gold/40">
              No. {String(i + 1).padStart(2, "0")}
            </p>
            <p className="mb-2 font-serif text-[1.05rem] tracking-[0.02em] text-gold">{e.date}</p>
            <p className="mb-3 font-serif text-xl italic leading-snug text-text sm:text-[1.4rem]">
              {e.title}
            </p>
            <p className="font-serif text-base leading-relaxed text-text/55 sm:text-[1.1rem]">{e.desc}</p>
          </div>
        ))}
      </div>
    </section>

    <div className="text-center">
      <Sigil onClick={onNavigate} />
      <p className="font-sc text-[0.6rem] uppercase tracking-[0.4em] text-gold/70">Agaveaften</p>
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
        <button
          type="button"
          className="fixed left-6 top-6 z-[100] cursor-pointer border-none bg-transparent font-sc text-xs uppercase tracking-[0.3em] text-gold/35 transition-colors duration-300 hover:text-gold/80"
          onClick={() => setPage("home")}
        >
          ← Tilbake
        </button>
      )}
      {page === "home" ? <LandingPage onNavigate={goToTimer} /> : <TequilaTimer audioContext={audioContext} />}
    </div>
  );
}