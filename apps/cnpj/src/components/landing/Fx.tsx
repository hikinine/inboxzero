'use client';

import { useEffect, useRef, useState } from 'react';

// Motion da landing: só o necessário. Entrada ao rolar e o relógio dos mocks.

export function useInView<T extends Element>(threshold = 0.15): [React.RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold, rootMargin: '0px 0px -6% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, inView];
}

/** Fade-up com leve blur quando entra na tela. `delay` (ms) faz o stagger. */
export function Reveal({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const [ref, inView] = useInView<HTMLDivElement>();
  return (
    <div ref={ref} className={`lp-reveal ${inView ? 'is-in' : ''} ${className}`} style={delay ? ({ '--d': `${delay}ms` } as React.CSSProperties) : undefined}>
      {children}
    </div>
  );
}

/**
 * Relógio dos mocks: conta de 0 a `total` a cada `ms`, espera `hold` passos e chama `onDone`.
 * Recomeça quando `key` muda. Com prefers-reduced-motion vai direto ao fim e não chama `onDone`.
 */
export function useSteps(total: number, ms: number, opts: { key?: unknown; hold?: number; run?: boolean; onDone?: () => void } = {}): number {
  const { key, hold = 0, run = true, onDone } = opts;
  const [step, setStep] = useState(0);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    if (!run) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setStep(total);
      return;
    }
    setStep(0);
    let s = 0;
    const id = setInterval(() => {
      s += 1;
      if (s <= total) setStep(s);
      if (s >= total + hold) {
        clearInterval(id);
        done.current?.();
      }
    }, ms);
    return () => clearInterval(id);
  }, [total, ms, key, hold, run]);
  return step;
}
