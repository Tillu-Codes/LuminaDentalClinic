import { useRef, useState, type ReactNode } from "react";

/** 3D tilt card: follows pointer/finger with perspective, with a moving gloss highlight. */
export function TiltCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 14}deg) rotateY(${(x - 0.5) * 16}deg) translateZ(8px)`;
    el.style.setProperty("--gx", `${x * 100}%`);
    el.style.setProperty("--gy", `${y * 100}%`);
  };
  const reset = () => {
    if (ref.current) ref.current.style.transform = "perspective(900px) rotateX(0) rotateY(0) translateZ(0)";
  };
  return (
    <div
      ref={ref}
      onPointerMove={move}
      onPointerLeave={reset}
      onPointerUp={reset}
      className={`relative transition-transform duration-200 ease-out will-change-transform [transform-style:preserve-3d] ${className}`}
      style={{ touchAction: "pan-y" }}
    >
      {children}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-200 [div:hover>&]:opacity-100"
        style={{ background: "radial-gradient(circle at var(--gx,50%) var(--gy,50%), rgba(255,255,255,.55), transparent 45%)" }}
      />
    </div>
  );
}

const teethBefore = [
  { x: 30, y: 62, w: 34, h: 52, r: -14, c: "#e9d29a" },
  { x: 70, y: 52, w: 36, h: 62, r: -8, c: "#efdca8" },
  { x: 112, y: 44, w: 30, h: 50, r: 6, c: "#e4c98c" },
  { x: 152, y: 42, w: 40, h: 66, r: -4, c: "#ecd69c" },
  { x: 204, y: 42, w: 36, h: 56, r: 9, c: "#e2c487" },
  { x: 248, y: 46, w: 32, h: 60, r: 4, c: "#ead49a" },
  { x: 292, y: 54, w: 36, h: 52, r: 12, c: "#e6cb90" },
  { x: 336, y: 64, w: 30, h: 48, r: 16, c: "#dfc183" },
];

function Teeth({ after }: { after: boolean }) {
  const n = 8;
  return (
    <svg viewBox="0 0 400 180" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id="gum" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e0705f" />
          <stop offset="1" stopColor="#c4493f" />
        </linearGradient>
        <radialGradient id="shine" cx="0.3" cy="0.2" r="0.8">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#fbeee6" />
        </radialGradient>
      </defs>
      <rect width="400" height="180" fill={after ? "#fbd9cc" : "#f3cdbd"} />
      <path d="M0 0H400V50Q200 80 0 50Z" fill="url(#gum)" />
      <path d="M0 150Q200 120 400 150V180H0Z" fill="#b8392f" opacity=".85" />
      {after
        ? Array.from({ length: n }).map((_, i) => {
            const t = i / (n - 1);
            const x = 28 + i * 43;
            const y = 52 + Math.pow(Math.abs(t - 0.5) * 2, 2) * 28;
            const h = 64 - Math.abs(t - 0.5) * 20;
            return (
              <g key={i} transform={`rotate(${(t - 0.5) * 8} ${x + 19} ${y})`}>
                <rect x={x} y={y} width="40" height={h} rx="16" fill="url(#shine)" stroke="#f1d9cd" strokeWidth="1.5" />
                <rect x={x + 7} y={y + 7} width="7" height={h * 0.45} rx="3.5" fill="#fff" opacity=".9" />
              </g>
            );
          })
        : teethBefore.map((t, i) => (
            <g key={i} transform={`rotate(${t.r} ${t.x + t.w / 2} ${t.y + t.h / 2})`}>
              <rect x={t.x} y={t.y} width={t.w} height={t.h} rx="12" fill={t.c} stroke="#b99a62" strokeWidth="1.2" />
              {i % 3 === 0 && <circle cx={t.x + t.w * 0.6} cy={t.y + t.h * 0.6} r="3" fill="#9c7a3e" opacity=".7" />}
            </g>
          ))}
    </svg>
  );
}

export function SmileSlider() {
  const [pos, setPos] = useState(50);
  const box = useRef<HTMLDivElement>(null);
  const set = (clientX: number) => {
    const r = box.current!.getBoundingClientRect();
    setPos(Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100)));
  };
  return (
    <div
      ref={box}
      className="relative aspect-[16/10] w-full select-none overflow-hidden rounded-[2rem] border-4 border-white shadow-[0_30px_60px_-20px_rgba(232,87,63,.5)]"
      style={{ touchAction: "pan-y" }}
      onPointerDown={(e) => {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        set(e.clientX);
      }}
      onPointerMove={(e) => e.buttons > 0 && set(e.clientX)}
    >
      <div className="absolute inset-0"><Teeth after={false} /></div>
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}><Teeth after /></div>
      <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-coral-deep">AFTER</span>
      <span className="absolute right-3 top-3 rounded-full bg-ink/80 px-3 py-1 text-xs font-bold text-white">BEFORE</span>
      <div className="absolute inset-y-0 w-1 -translate-x-1/2 bg-white shadow-lg" style={{ left: `${pos}%` }}>
        <div className="absolute top-1/2 left-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-coral-deep shadow-xl">
          <span className="text-lg font-bold">⇆</span>
        </div>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={pos}
        onChange={(e) => setPos(+e.target.value)}
        aria-label="Compare before and after"
        className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
        style={{ pointerEvents: "none" }}
      />
    </div>
  );
}
