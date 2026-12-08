/**
 * @file JuiceEffectsLayer.tsx
 * @description Capa ligera de retroalimentación visual ("juice") sin bloqueo de clics:
 * 1) Monedas doradas + etiquetas "+$" que nacen sobre la caja/modal y vuelan en curva
 *    fluida hacia el contador de dinero en la barra superior.
 * 2) Confeti colorido y destellos dorados en canvas 2D al ganar un Duelo Culinario,
 *    subir de nivel o reclamar un premio especial.
 * Respeta prefers-reduced-motion y solo ejecuta requestAnimationFrame mientras hay partículas activas.
 */

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import { FloatingLabelScale, getFloatingLabelScaleMultiplier } from '../types/bakery';

export interface MoneyFlightPayload {
  amount: number;
  startX: number;
  startY: number;
  kind?: 'sale' | 'tip' | 'bonus';
}

export interface JuiceEffectsHandle {
  spawnMoneyFlight: (payload: MoneyFlightPayload) => void;
  triggerCelebration: (mode?: 'victory' | 'daily') => void;
}

interface JuiceEffectsLayerProps {
  cashTargetRef: React.RefObject<HTMLElement | null>;
  onCashArrived?: () => void;
  particlesEnabled?: boolean;
  reducedMotion?: boolean;
  floatingLabelScale?: FloatingLabelScale;
}

interface ActiveCoinFlight {
  id: number;
  el: HTMLDivElement;
  startX: number;
  startY: number;
  ctrlX: number;
  ctrlY: number;
  endX: number;
  endY: number;
  age: number;
  duration: number;
  notified: boolean;
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  rotSpeed: number;
  tiltPhase: number;
  tiltSpeed: number;
  age: number;
  maxAge: number;
  shape: 'ribbon' | 'sparkle';
}

const MAX_ACTIVE_COINS = 14;
const CONFETTI_COLORS = [
  '#f3be61',
  '#d47d2c',
  '#2a6f40',
  '#e05a47',
  '#7c45a8',
  '#4ea3c8',
  '#fff3d1',
];

function createCoinDomNode(
  amount: number,
  kind: 'sale' | 'tip' | 'bonus',
  labelScaleMult: number,
): HTMLDivElement {
  const el = document.createElement('div');
  el.style.position = 'fixed';
  el.style.left = '0';
  el.style.top = '0';
  el.style.pointerEvents = 'none';
  el.style.willChange = 'transform, opacity';
  el.style.display = 'inline-flex';
  el.style.alignItems = 'center';
  el.style.gap = '4px';
  el.style.padding = '2px 7px 2px 4px';
  el.style.borderRadius = '9999px';
  el.style.fontFamily = 'ui-monospace, SFMono-Regular, Menlo, monospace';
  el.style.fontVariantNumeric = 'tabular-nums';
  el.style.fontSize = `${Math.round(12 * labelScaleMult)}px`;
  el.style.fontWeight = '800';
  el.style.letterSpacing = '-0.01em';
  el.style.whiteSpace = 'nowrap';
  el.style.boxShadow = '0 3px 10px rgba(30, 19, 11, 0.24)';

  if (kind === 'tip') {
    el.style.background = '#b87314';
    el.style.color = '#fffaf0';
    el.style.border = '1px solid rgba(255, 232, 168, 0.7)';
  } else if (kind === 'bonus') {
    el.style.background = '#d47d2c';
    el.style.color = '#ffffff';
    el.style.border = '1px solid rgba(255, 240, 194, 0.8)';
  } else {
    el.style.background = '#235c35';
    el.style.color = '#fffdf7';
    el.style.border = '1px solid rgba(243, 190, 97, 0.75)';
  }

  // Moneda dorada SVG inline ligera
  const coin = document.createElement('span');
  coin.style.display = 'inline-flex';
  coin.style.width = '16px';
  coin.style.height = '16px';
  coin.style.borderRadius = '9999px';
  coin.style.alignItems = 'center';
  coin.style.justifyContent = 'center';
  coin.style.background = 'linear-gradient(135deg, #ffe27a 0%, #e5a324 55%, #b56f0d 100%)';
  coin.style.border = '1px solid #fff4c2';
  coin.style.color = '#633705';
  coin.style.fontSize = '10px';
  coin.style.fontWeight = '900';
  coin.textContent = '$';

  const label = document.createElement('span');
  const formatted = Number.isInteger(amount) ? amount.toFixed(0) : amount.toFixed(2);
  label.textContent = `+$${formatted}`;

  el.appendChild(coin);
  el.appendChild(label);
  return el;
}

export const JuiceEffectsLayer = forwardRef<JuiceEffectsHandle, JuiceEffectsLayerProps>(
  (
    {
      cashTargetRef,
      onCashArrived,
      particlesEnabled = true,
      reducedMotion = false,
      floatingLabelScale = 'normal',
    },
    ref,
  ) => {
    const coinLayerRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const onCashArrivedRef = useRef(onCashArrived);
    onCashArrivedRef.current = onCashArrived;
    const particlesEnabledRef = useRef(particlesEnabled);
    particlesEnabledRef.current = particlesEnabled;
    const userReducedMotionRef = useRef(reducedMotion);
    userReducedMotionRef.current = reducedMotion;
    const floatingLabelScaleRef = useRef<FloatingLabelScale>(floatingLabelScale);
    floatingLabelScaleRef.current = floatingLabelScale;

    const activeCoinsRef = useRef<ActiveCoinFlight[]>([]);
    const confettiRef = useRef<ConfettiPiece[]>([]);
    const rafIdRef = useRef<number>(0);
    const lastFrameTsRef = useRef<number>(0);
    const nextCoinIdRef = useRef<number>(1);
    const reducedMotionRef = useRef<boolean>(false);

    useEffect(() => {
      if (!particlesEnabled || reducedMotion) {
        activeCoinsRef.current.forEach((c) => c.el.remove());
        activeCoinsRef.current = [];
        confettiRef.current = [];
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (canvas && ctx) {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
      }
    }, [particlesEnabled, reducedMotion]);

    useEffect(() => {
      if (typeof window === 'undefined' || !window.matchMedia) return;
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      reducedMotionRef.current = mq.matches;
      const onChange = (e: MediaQueryListEvent) => {
        reducedMotionRef.current = e.matches;
      };
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }, []);

    const syncCanvasSize = useCallback(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
      }
    }, []);

    useEffect(() => {
      syncCanvasSize();
      window.addEventListener('resize', syncCanvasSize);
      return () => {
        window.removeEventListener('resize', syncCanvasSize);
        if (rafIdRef.current) {
          cancelAnimationFrame(rafIdRef.current);
          rafIdRef.current = 0;
        }
        activeCoinsRef.current.forEach((c) => c.el.remove());
        activeCoinsRef.current = [];
        confettiRef.current = [];
      };
    }, [syncCanvasSize]);

    const runLoop = useCallback((ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastFrameTsRef.current) / 1000));
      lastFrameTsRef.current = ts;

      // 1. Actualizar vuelos de monedas doradas hacia el contador superior
      const coins = activeCoinsRef.current;
      for (let i = coins.length - 1; i >= 0; i--) {
        const c = coins[i];
        c.age += dt;
        const rawT = Math.min(1, c.age / c.duration);
        // Curva suave ease-in-out cúbica
        const t =
          rawT < 0.5
            ? 4 * rawT * rawT * rawT
            : 1 - Math.pow(-2 * rawT + 2, 3) / 2;

        const inv = 1 - t;
        const x = inv * inv * c.startX + 2 * inv * t * c.ctrlX + t * t * c.endX;
        const y = inv * inv * c.startY + 2 * inv * t * c.ctrlY + t * t * c.endY;

        // Sube con ligera expansión y se encoge suavemente al entrar al contador
        const scale =
          rawT < 0.16
            ? 0.72 + (rawT / 0.16) * 0.36
            : rawT > 0.78
              ? 1.08 - ((rawT - 0.78) / 0.22) * 0.48
              : 1.08;
        const opacity =
          rawT < 0.12
            ? rawT / 0.12
            : rawT > 0.82
              ? Math.max(0, 1 - (rawT - 0.82) / 0.18)
              : 1;

        c.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
        c.el.style.opacity = opacity.toFixed(3);

        if (rawT >= 0.88 && !c.notified) {
          c.notified = true;
          onCashArrivedRef.current?.();
        }

        if (rawT >= 1) {
          c.el.remove();
          coins.splice(i, 1);
        }
      }

      // 2. Actualizar confeti y destellos en canvas 2D
      const pieces = confettiRef.current;
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

          for (let i = pieces.length - 1; i >= 0; i--) {
            const p = pieces[i];
            p.age += dt;
            if (p.age >= p.maxAge || p.y > window.innerHeight + 40) {
              pieces.splice(i, 1);
              continue;
            }

            p.vy += (p.shape === 'sparkle' ? 140 : 420) * dt;
            p.vx *= Math.pow(0.985, dt * 60);
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.rotation += p.rotSpeed * dt;
            p.tiltPhase += p.tiltSpeed * dt;

            const fadeStart = p.maxAge * 0.72;
            const alpha =
              p.age > fadeStart
                ? Math.max(0, 1 - (p.age - fadeStart) / (p.maxAge - fadeStart))
                : 1;

            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rotation);

            if (p.shape === 'sparkle') {
              const s = p.size * (0.75 + Math.sin(p.tiltPhase) * 0.25);
              ctx.fillStyle = p.color;
              ctx.beginPath();
              ctx.moveTo(0, -s);
              ctx.quadraticCurveTo(s * 0.2, -s * 0.2, s, 0);
              ctx.quadraticCurveTo(s * 0.2, s * 0.2, 0, s);
              ctx.quadraticCurveTo(-s * 0.2, s * 0.2, -s, 0);
              ctx.quadraticCurveTo(-s * 0.2, -s * 0.2, 0, -s);
              ctx.closePath();
              ctx.fill();
            } else {
              const squash = Math.max(0.25, Math.abs(Math.cos(p.tiltPhase)));
              ctx.fillStyle = p.color;
              ctx.fillRect(-p.size * 0.65, -p.size * 0.35 * squash, p.size * 1.3, p.size * 0.7 * squash);
            }

            ctx.restore();
          }
        }
      }

      if (document.hidden) {
        rafIdRef.current = 0;
        return;
      }

      if (coins.length > 0 || pieces.length > 0) {
        rafIdRef.current = requestAnimationFrame(runLoop);
      } else {
        rafIdRef.current = 0;
      }
    }, []);

    useEffect(() => {
      const onVisibilityChange = () => {
        if (document.hidden) {
          if (rafIdRef.current) {
            cancelAnimationFrame(rafIdRef.current);
            rafIdRef.current = 0;
          }
        } else if (
          rafIdRef.current === 0 &&
          (activeCoinsRef.current.length > 0 || confettiRef.current.length > 0)
        ) {
          lastFrameTsRef.current = performance.now();
          rafIdRef.current = requestAnimationFrame(runLoop);
        }
      };
      document.addEventListener('visibilitychange', onVisibilityChange);
      return () => document.removeEventListener('visibilitychange', onVisibilityChange);
    }, [runLoop]);

    const ensureLoopRunning = useCallback(() => {
      if (document.hidden) return;
      if (rafIdRef.current === 0) {
        lastFrameTsRef.current = performance.now();
        rafIdRef.current = requestAnimationFrame(runLoop);
      }
    }, [runLoop]);

    const spawnMoneyFlight = useCallback(
      ({ amount, startX, startY, kind = 'sale' }: MoneyFlightPayload) => {
        const container = coinLayerRef.current;
        if (!container || amount <= 0) return;

        // Respetar movimiento reducido, partículas desactivadas o app en segundo plano
        if (
          reducedMotionRef.current ||
          userReducedMotionRef.current ||
          !particlesEnabledRef.current ||
          document.hidden
        ) {
          onCashArrivedRef.current?.();
          return;
        }

        // Limitar simultaneidad para mantener fluidez a 3x
        const coins = activeCoinsRef.current;
        if (coins.length >= MAX_ACTIVE_COINS) {
          const oldest = coins.shift();
          oldest?.el.remove();
        }

        const targetRect = cashTargetRef.current?.getBoundingClientRect();
        const endX = targetRect
          ? targetRect.left + targetRect.width * 0.55
          : window.innerWidth * 0.28;
        const endY = targetRect ? targetRect.top + targetRect.height * 0.5 : 22;

        const safeStartX = Math.max(36, Math.min(window.innerWidth - 36, startX));
        const safeStartY = Math.max(60, Math.min(window.innerHeight - 60, startY));

        // Arco suave hacia arriba y ligeramente desplazado lateralmente
        const midX = (safeStartX + endX) * 0.5 + (Math.random() - 0.5) * 70;
        const midY = Math.min(safeStartY, endY) - 48 - Math.random() * 28;

        const labelMult = getFloatingLabelScaleMultiplier(floatingLabelScaleRef.current);
        const el = createCoinDomNode(amount, kind, labelMult);
        el.style.transform = `translate3d(${safeStartX}px, ${safeStartY}px, 0) translate(-50%, -50%) scale(0.75)`;
        el.style.opacity = '0';
        container.appendChild(el);

        coins.push({
          id: nextCoinIdRef.current++,
          el,
          startX: safeStartX,
          startY: safeStartY,
          ctrlX: midX,
          ctrlY: Math.max(18, midY),
          endX,
          endY,
          age: 0,
          duration: kind === 'bonus' ? 0.92 : 0.82,
          notified: false,
        });

        ensureLoopRunning();
      },
      [cashTargetRef, ensureLoopRunning],
    );

    const triggerCelebration = useCallback(
      (mode: 'victory' | 'daily' = 'victory') => {
        if (
          reducedMotionRef.current ||
          userReducedMotionRef.current ||
          !particlesEnabledRef.current ||
          document.hidden
        ) {
          return;
        }
        syncCanvasSize();

        const w = window.innerWidth;
        const h = window.innerHeight;
        const pieces = confettiRef.current;
        const count = mode === 'victory' ? 84 : 30;
        const MAX_CONFETTI_PIECES = 120;
        if (pieces.length + count > MAX_CONFETTI_PIECES) {
          pieces.splice(0, pieces.length + count - MAX_CONFETTI_PIECES);
        }

        for (let i = 0; i < count; i++) {
          const isSparkle = i % 4 === 0;
          let originX = w * 0.5;
          let originY = h * 0.35;
          let vx = (Math.random() - 0.5) * 460;
          let vy = -220 - Math.random() * 280;

          if (mode === 'victory') {
            const lane = i % 3;
            if (lane === 0) {
              originX = w * (0.14 + Math.random() * 0.16);
              originY = h * (0.28 + Math.random() * 0.2);
              vx = 120 + Math.random() * 260;
              vy = -260 - Math.random() * 240;
            } else if (lane === 1) {
              originX = w * (0.7 + Math.random() * 0.16);
              originY = h * (0.28 + Math.random() * 0.2);
              vx = -120 - Math.random() * 260;
              vy = -260 - Math.random() * 240;
            } else {
              originX = w * (0.32 + Math.random() * 0.36);
              originY = h * (0.12 + Math.random() * 0.12);
              vx = (Math.random() - 0.5) * 320;
              vy = -120 - Math.random() * 190;
            }
          }

          pieces.push({
            x: originX,
            y: originY,
            vx,
            vy,
            size: isSparkle ? 7 + Math.random() * 5 : 6 + Math.random() * 5,
            color: isSparkle
              ? i % 8 === 0
                ? '#fff7d6'
                : '#f3be61'
              : CONFETTI_COLORS[i % CONFETTI_COLORS.length],
            rotation: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 8,
            tiltPhase: Math.random() * Math.PI * 2,
            tiltSpeed: 5 + Math.random() * 6,
            age: 0,
            maxAge: (mode === 'victory' ? 2.1 : 1.35) + Math.random() * 0.85,
            shape: isSparkle ? 'sparkle' : 'ribbon',
          });
        }

        ensureLoopRunning();
      },
      [ensureLoopRunning, syncCanvasSize],
    );

    useImperativeHandle(
      ref,
      () => ({
        spawnMoneyFlight,
        triggerCelebration,
      }),
      [spawnMoneyFlight, triggerCelebration],
    );

    return (
      <>
        <div
          ref={coinLayerRef}
          className="pointer-events-none fixed inset-0 z-35 overflow-hidden"
          aria-hidden="true"
        />
        <canvas
          ref={canvasRef}
          className="pointer-events-none fixed inset-0 z-50"
          aria-hidden="true"
        />
      </>
    );
  },
);

JuiceEffectsLayer.displayName = 'JuiceEffectsLayer';
