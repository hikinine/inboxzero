'use client';

/**
 * Efeitos da landing (sem dependências): canvas animados no hero, brilho que segue o ponteiro,
 * tilt 3D e texto que "decodifica". Tudo pausa fora da tela e respeita prefers-reduced-motion.
 * Arquivo idêntico em apps/cnpj e apps/fipe — a cor vem de --accent-rgb.
 */

import { useEffect, useRef, useState } from 'react';

function prefersReduced() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// ---------- ponteiro: spotlight (.fx-spot) e tilt (.fx-tilt) ---------------------

export function PointerFx() {
  useEffect(() => {
    if (prefersReduced() || !window.matchMedia('(pointer: fine)').matches) return;
    let raf = 0;
    let x = 0;
    let y = 0;
    const apply = () => {
      raf = 0;
      document.querySelectorAll<HTMLElement>('.fx-spot').forEach((el) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${x - r.left}px`);
        el.style.setProperty('--my', `${y - r.top}px`);
      });
      document.querySelectorAll<HTMLElement>('.fx-tilt').forEach((el) => {
        const r = el.getBoundingClientRect();
        const inside = x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
        if (!inside) {
          el.style.transform = '';
          return;
        }
        const px = (x - r.left) / r.width - 0.5;
        const py = (y - r.top) / r.height - 0.5;
        const max = Number(el.dataset.tilt || 5);
        el.style.transform = `perspective(1400px) rotateX(${(-py * max).toFixed(2)}deg) rotateY(${(px * max).toFixed(2)}deg)`;
      });
    };
    const on = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      if (!raf) raf = requestAnimationFrame(apply);
    };
    window.addEventListener('pointermove', on, { passive: true });
    return () => {
      window.removeEventListener('pointermove', on);
      cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}

// ---------- texto que decodifica ------------------------------------------------

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#%&*+=<>';

export function Scramble({ text, delay = 0, className = '' }: { text: string; delay?: number; className?: string }) {
  const [out, setOut] = useState(text);
  useEffect(() => {
    if (prefersReduced()) return;
    let frame = 0;
    let id: ReturnType<typeof setInterval> | undefined;
    const t = setTimeout(() => {
      id = setInterval(() => {
        const reveal = frame / 2.2;
        setOut(
          text
            .split('')
            .map((c, i) => (i < reveal || c === ' ' ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0]))
            .join(''),
        );
        frame += 1;
        if (reveal >= text.length) clearInterval(id);
      }, 28);
    }, delay);
    return () => {
      clearTimeout(t);
      if (id) clearInterval(id);
    };
  }, [text, delay]);
  return (
    <span className={className} aria-label={text}>
      <span aria-hidden>{out}</span>
    </span>
  );
}

// ---------- canvas base ---------------------------------------------------------

type Pointer = { x: number; y: number; active: boolean };
type Scene = (ctx: CanvasRenderingContext2D, ptr: Pointer) => { resize(w: number, h: number): void; frame(t: number, dt: number): void };

function FxCanvas({ scene, className = '' }: { scene: Scene; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const ptr: Pointer = { x: 0, y: 0, active: false };
    const s = scene(ctx, ptr);
    let w = 0;
    let h = 0;
    const size = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      s.resize(w, h);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(canvas);

    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      ptr.x = e.clientX - r.left;
      ptr.y = e.clientY - r.top;
      ptr.active = ptr.y >= 0 && ptr.y <= r.height;
    };
    window.addEventListener('pointermove', move, { passive: true });

    const reduced = prefersReduced();
    let visible = true;
    const io = new IntersectionObserver((en) => (visible = !!en[0]?.isIntersecting));
    io.observe(canvas);

    let raf = 0;
    let last = performance.now();
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(50, t - last);
      last = t;
      if (!visible || document.hidden) return;
      s.frame(t, dt);
    };
    if (reduced) s.frame(4000, 16);
    else raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', move);
    };
  }, [scene]);
  return <canvas ref={ref} className={className} aria-hidden />;
}

// ---------- cena: constelação de empresas (CNPJ) --------------------------------

function constellation(rgb: string): Scene {
  return (ctx, ptr) => {
    type N = { x: number; y: number; vx: number; vy: number; r: number; hub: boolean; ph: number };
    type P = { a: number; b: number; t: number; dur: number };
    let nodes: N[] = [];
    let pulses: P[] = [];
    let W = 0;
    let H = 0;
    let spawn = 0;
    const LINK = 135;
    return {
      resize(w, h) {
        W = w;
        H = h;
        const n = Math.round(Math.min(170, Math.max(55, (w * h) / 7000)));
        nodes = Array.from({ length: n }, () => ({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.22,
          vy: (Math.random() - 0.5) * 0.22,
          r: Math.random() * 1.3 + 0.6,
          hub: Math.random() < 0.07,
          ph: Math.random() * Math.PI * 2,
        }));
        pulses = [];
      },
      frame(t, dt) {
        ctx.clearRect(0, 0, W, H);
        const k = dt / 16;
        for (const n of nodes) {
          n.x += n.vx * k;
          n.y += n.vy * k;
          if (ptr.active) {
            const dx = ptr.x - n.x;
            const dy = ptr.y - n.y;
            const d = Math.hypot(dx, dy);
            if (d < 180 && d > 1) {
              n.x += (dx / d) * 0.35 * k;
              n.y += (dy / d) * 0.35 * k;
            }
          }
          if (n.x < -20) n.x = W + 20;
          if (n.x > W + 20) n.x = -20;
          if (n.y < -20) n.y = H + 20;
          if (n.y > H + 20) n.y = -20;
        }
        // ligações
        const near: [number, number][] = [];
        ctx.lineWidth = 1;
        for (let i = 0; i < nodes.length; i++) {
          const a = nodes[i];
          for (let j = i + 1; j < nodes.length; j++) {
            const b = nodes[j];
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            if (Math.abs(dx) > LINK || Math.abs(dy) > LINK) continue;
            const d = Math.hypot(dx, dy);
            if (d > LINK) continue;
            const al = (1 - d / LINK) * (a.hub || b.hub ? 0.6 : 0.34);
            ctx.strokeStyle = `rgba(${rgb},${al.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
            if (d < LINK * 0.8) near.push([i, j]);
          }
          if (ptr.active) {
            const d = Math.hypot(a.x - ptr.x, a.y - ptr.y);
            if (d < 170) {
              ctx.strokeStyle = `rgba(255,255,255,${((1 - d / 170) * 0.35).toFixed(3)})`;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(ptr.x, ptr.y);
              ctx.stroke();
            }
          }
        }
        // pulsos viajando nas ligações ("dados passando")
        spawn -= dt;
        if (spawn <= 0 && near.length) {
          const [a, b] = near[(Math.random() * near.length) | 0];
          pulses.push(Math.random() < 0.5 ? { a, b, t: 0, dur: 700 + Math.random() * 700 } : { a: b, b: a, t: 0, dur: 700 + Math.random() * 700 });
          spawn = 70;
        }
        pulses = pulses.filter((p) => (p.t += dt) < p.dur);
        for (const p of pulses) {
          const a = nodes[p.a];
          const b = nodes[p.b];
          if (!a || !b) continue;
          const q = p.t / p.dur;
          const x = a.x + (b.x - a.x) * q;
          const y = a.y + (b.y - a.y) * q;
          const g = ctx.createRadialGradient(x, y, 0, x, y, 9);
          g.addColorStop(0, `rgba(255,255,255,${(0.9 * Math.sin(q * Math.PI)).toFixed(3)})`);
          g.addColorStop(0.35, `rgba(${rgb},${(0.6 * Math.sin(q * Math.PI)).toFixed(3)})`);
          g.addColorStop(1, `rgba(${rgb},0)`);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, 9, 0, Math.PI * 2);
          ctx.fill();
        }
        // nós
        for (const n of nodes) {
          const tw = 0.65 + 0.35 * Math.sin(t / 900 + n.ph);
          if (n.hub) {
            const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, 14);
            g.addColorStop(0, `rgba(${rgb},${(0.5 * tw).toFixed(3)})`);
            g.addColorStop(1, `rgba(${rgb},0)`);
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(n.x, n.y, 14, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.95)';
            ctx.beginPath();
            ctx.arc(n.x, n.y, 2.2, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = `rgba(${rgb},${(0.95 * tw).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      },
    };
  };
}

// ---------- cena: estrada em perspectiva (FIPE) ---------------------------------

function highway(rgb: string): Scene {
  return (ctx, ptr) => {
    type Car = { lane: number; z: number; v: number; dir: 1 | -1 };
    let W = 0;
    let H = 0;
    let cars: Car[] = [];
    let off = 0;
    let vx = 0;
    const LANES = [-3.2, -2.2, -1.2, 1.2, 2.2, 3.2];
    const mk = (z = Math.random()): Car => {
      const lane = LANES[(Math.random() * LANES.length) | 0];
      return { lane, z, v: 0.00018 + Math.random() * 0.00022, dir: lane < 0 ? 1 : -1 };
    };
    return {
      resize(w, h) {
        W = w;
        H = h;
        cars = Array.from({ length: Math.round(Math.max(18, w / 45)) }, () => mk());
      },
      frame(t, dt) {
        ctx.clearRect(0, 0, W, H);
        const hz = H * 0.46;
        const target = ptr.active ? (ptr.x / W - 0.5) * W * 0.18 : 0;
        vx += (target - vx) * 0.04;
        const cx = W / 2 + vx;
        const depth = H - hz;
        const proj = (lx: number, z: number) => {
          // z: 0 = horizonte, 1 = perto
          const s = z * z;
          return [cx + lx * s * W * 0.16 - vx * s * 0.0, hz + depth * s] as const;
        };

        // brilho do horizonte
        const glow = ctx.createRadialGradient(cx, hz, 0, cx, hz, W * 0.6);
        glow.addColorStop(0, `rgba(${rgb},0.30)`);
        glow.addColorStop(0.4, `rgba(${rgb},0.06)`);
        glow.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = `rgba(${rgb},0.55)`;
        ctx.fillRect(0, hz - 0.5, W, 1);

        // linhas longitudinais
        for (let i = -14; i <= 14; i++) {
          const [x1, y1] = proj(i * 0.8, 1.25);
          const g = ctx.createLinearGradient(cx, hz, x1, y1);
          g.addColorStop(0, `rgba(${rgb},0)`);
          g.addColorStop(1, `rgba(${rgb},${i === 0 ? 0.0 : 0.28})`);
          ctx.strokeStyle = g;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cx, hz);
          ctx.lineTo(x1, y1);
          ctx.stroke();
        }
        // linhas transversais andando
        off = (off + dt * 0.00032) % 1;
        const M = 22;
        for (let k = 0; k < M; k++) {
          const z = ((k + off * 1) / M) * 1.2;
          const y = hz + depth * z * z;
          if (y > H) continue;
          ctx.strokeStyle = `rgba(${rgb},${(Math.min(1, z) * 0.32).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(W, y);
          ctx.stroke();
        }
        // faixa central tracejada
        for (let k = 0; k < 14; k++) {
          const z0 = ((k + off * 2) % 14) / 14;
          const z1 = z0 + 0.025;
          const [a, b] = proj(0, z0);
          const [c, d] = proj(0, z1);
          ctx.strokeStyle = `rgba(255,255,255,${(z0 * 0.5).toFixed(3)})`;
          ctx.lineWidth = Math.max(1, z0 * 3);
          ctx.beginPath();
          ctx.moveTo(a, b);
          ctx.lineTo(c, d);
          ctx.stroke();
        }
        // rastros de luz: faróis vindo, lanternas indo
        for (const c of cars) {
          c.z += c.v * dt * c.dir;
          if (c.z > 1.15 || c.z < 0.02) Object.assign(c, mk(c.dir === 1 ? 0.03 : 1.1));
          const tail = 0.07 * c.z + 0.01;
          const [x0, y0] = proj(c.lane, c.z);
          const [x1, y1] = proj(c.lane, c.z - tail * c.dir);
          const head = c.dir === 1 ? '255,244,214' : '255,70,70';
          const g = ctx.createLinearGradient(x1, y1, x0, y0);
          g.addColorStop(0, `rgba(${head},0)`);
          g.addColorStop(1, `rgba(${head},${Math.min(0.95, c.z * 1.1).toFixed(3)})`);
          ctx.strokeStyle = g;
          ctx.lineWidth = Math.max(0.6, c.z * 4.5);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x0, y0);
          ctx.stroke();
          ctx.lineCap = 'butt';
        }
        // estrelas no céu
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        for (let i = 0; i < 70; i++) {
          const sx = (i * 9301 + 49297) % 233280;
          const x = (sx / 233280) * W;
          const y = (((i * 7919) % 1000) / 1000) * hz * 0.9;
          const tw = 0.4 + 0.6 * Math.abs(Math.sin(t / 1300 + i));
          ctx.globalAlpha = tw * 0.6;
          ctx.fillRect(x, y, 1.2, 1.2);
        }
        ctx.globalAlpha = 1;
      },
    };
  };
}

const scenes = new Map<string, Scene>();
function sceneFor(kind: 'constellation' | 'highway', rgb: string) {
  const key = kind + rgb;
  if (!scenes.has(key)) scenes.set(key, kind === 'constellation' ? constellation(rgb) : highway(rgb));
  return scenes.get(key)!;
}

export function HeroCanvas({ kind, rgb, className = '' }: { kind: 'constellation' | 'highway'; rgb: string; className?: string }) {
  return <FxCanvas scene={sceneFor(kind, rgb)} className={className} />;
}

// ---------- faixa de dados correndo ---------------------------------------------

export function Ticker({ items }: { items: string[] }) {
  const row = (
    <div className="flex shrink-0 items-center">
      {items.map((t, i) => (
        <span key={i} className="mono flex items-center gap-3 px-6 text-[12px] uppercase tracking-[0.14em] text-fog">
          <span className="h-1 w-1 rounded-full" style={{ background: 'rgb(var(--accent-rgb))', boxShadow: '0 0 8px rgb(var(--accent-rgb))' }} />
          {t}
        </span>
      ))}
    </div>
  );
  return (
    <div className="fx-ticker relative overflow-hidden border-y border-graphite/80 bg-carbon/60 py-3.5 backdrop-blur">
      <div className="ec-marquee flex w-max">
        {row}
        {row}
      </div>
    </div>
  );
}
