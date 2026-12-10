/**
 * @file QuickOnboardingModal.tsx
 * @description Guía interactiva rápida de 3 pasos para jugadores nuevos de
 * "Mi Pequeña Panadería — Simulador de Panadería 3D" (cerrable y saltable).
 */

import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crown,
  Flame,
  Hammer,
  Sparkles,
  Swords,
  Trophy,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { soundEngine } from '../audio/soundEngine';

const ONBOARDING_STORAGE_PREFIX = 'migamia_quick_onboarding_v1_';

function getOnboardingKey(accountId?: string | null): string {
  const clean = (accountId || 'guest').trim() || 'guest';
  return `${ONBOARDING_STORAGE_PREFIX}${clean}`;
}

export function isQuickOnboardingCompleted(accountId?: string | null): boolean {
  try {
    return window.localStorage.getItem(getOnboardingKey(accountId)) === 'done';
  } catch {
    return false;
  }
}

export function markQuickOnboardingCompleted(accountId?: string | null): void {
  try {
    window.localStorage.setItem(getOnboardingKey(accountId), 'done');
  } catch {
    // Almacenamiento local restringido
  }
}

interface QuickOnboardingModalProps {
  open: boolean;
  bakeryFullTag: string;
  onClose: () => void;
  onOpenLeague?: () => void;
}

export const QuickOnboardingModal: React.FC<QuickOnboardingModalProps> = ({
  open,
  bakeryFullTag,
  onClose,
  onOpenLeague,
}) => {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [step, setStep] = useState<number>(0);
  const [copiedTag, setCopiedTag] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStep(0);
    setCopiedTag(false);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        soundEngine.playUiTap();
        onClose();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        soundEngine.playUiTap();
        setStep((prev) => Math.min(2, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        soundEngine.playUiTap();
        setStep((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const displayTag = bakeryFullTag && bakeryFullTag.includes('#') ? bakeryFullTag : 'MiPanaderia#0000';

  const handleCopyTag = async () => {
    soundEngine.playUiTap();
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(displayTag);
      } else {
        const ta = document.createElement('textarea');
        ta.value = displayTag;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedTag(true);
      window.setTimeout(() => setCopiedTag(false), 2200);
    } catch {
      setCopiedTag(false);
    }
  };

  const steps = [
    {
      badge: isEn ? 'STEP 1 OF 3 · YOUR BAKERY' : 'PASO 1 DE 3 · TU PANADERÍA',
      title: isEn
        ? 'Bake, Serve & Build Your Bakery'
        : 'Hornea, Atiende y Construye tu Local',
      body: isEn
        ? 'Bake fresh artisan bread, serve orders at the counter and tables, and expand your shop by buying ovens, furniture, and 3D walls from the Store and Design menus.'
        : 'Hornea pan artesanal recién salido del horno, atiende pedidos en vitrina y caja, y mejora tu local comprando hornos, muebles y paredes 3D desde Tienda y Diseño.',
      accentFrom: 'from-[#9a3412]',
      accentTo: 'to-[#c2410c]',
      icon: Flame,
      secondaryIcon: Hammer,
      highlights: isEn
        ? [
            { label: 'Fresh Oven Batches', desc: 'Bake & restock display cases' },
            { label: '3D Walls & Furniture', desc: 'Buy, place & customize freely' },
            { label: 'Level & Upgrades', desc: 'Unlock faster staff & recipes' },
          ]
        : [
            { label: 'Hornea y Atiende', desc: 'Llena vitrinas y cobra pedidos' },
            { label: 'Paredes y Muebles 3D', desc: 'Compra, mueve y amplía tu tienda' },
            { label: 'Mejoras Artesanales', desc: 'Sube de nivel y equipa tu cocina' },
          ],
    },
    {
      badge: isEn ? 'STEP 2 OF 3 · RANKED LEAGUE' : 'PASO 2 DE 3 · LIGA CLASIFICATORIA',
      title: isEn
        ? 'Compete in 10-Minigame Duels (+12 LP)'
        : 'Compite en Liga y Gana +12 LP',
      body: isEn
        ? 'Open League / Ranked to face head-to-head 10-minigame 3D physics duels against rival chefs. Every win awards +12 LP to climb tiers and unlock exclusive League recipes.'
        : 'Entra a Liga / Clasificatoria para competir en duelos de 10 minijuegos con físicas 3D. Cada victoria te otorga +12 LP para subir de rango y desbloquear recetas exclusivas.',
      accentFrom: 'from-[#92400e]',
      accentTo: 'to-[#b45309]',
      icon: Trophy,
      secondaryIcon: Swords,
      highlights: isEn
        ? [
            { label: '10 3D Minigames', desc: 'Dough, oven heat, glaze & speed' },
            { label: '+12 LP per Victory', desc: 'Real ranked progression in Firestore' },
            { label: 'Exclusive Recipes', desc: 'Sell high-value League breads in shop' },
          ]
        : [
            { label: '10 Minijuegos 3D', desc: 'Horno, amasado, glaseado y precisión' },
            { label: '+12 LP por Victoria', desc: 'Progreso clasificatorio guardado en la nube' },
            { label: 'Recetas Exclusivas', desc: 'Desbloquea panes premium para tu tienda' },
          ],
    },
    {
      badge: isEn ? 'STEP 3 OF 3 · FRIENDS & ELITE' : 'PASO 3 DE 3 · AMIGOS Y ÉLITE',
      title: isEn
        ? 'Share Your #0000 Tag & Reach Elite Chef'
        : 'Comparte tu #0000 y Sube a Chef de Élite',
      body: isEn
        ? 'Share your personal #0000 tag to add friends and send instant duel invites, or tap Quick Match (with Ghost Chef ready in 8s) so you never wait to play and climb to Elite Chef.'
        : 'Comparte tu etiqueta #0000 para agregar amigos y enviar retos al instante, o usa el matchmaking rápido (con Chef Fantasma en 8s) para jugar sin esperas y llegar a Chef de Élite.',
      accentFrom: 'from-[#065f46]',
      accentTo: 'to-[#047857]',
      icon: Users,
      secondaryIcon: Crown,
      highlights: isEn
        ? [
            { label: 'Live Friend Invites', desc: 'Accept duels directly in real time' },
            { label: '8s Fast Matchmaking', desc: 'Instant Ghost Chef rival when solo' },
            { label: 'Road to Elite Chef', desc: 'Earn frames, outfits & top rank' },
          ]
        : [
            { label: 'Retos en Tiempo Real', desc: 'Acepta amistades y duelos al instante' },
            { label: 'Matchmaking en 8s', desc: 'Rival Chef Fantasma si no hay espera' },
            { label: 'Camino a Chef de Élite', desc: 'Gana marcos, atuendos y prestigio' },
          ],
    },
  ];

  const current = steps[step] ?? steps[0];
  const PrimaryIcon = current.icon;
  const SecondaryIcon = current.secondaryIcon;

  return (
    <div
      className="fixed inset-0 z-[72] flex items-center justify-center bg-[#120703]/78 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-onboarding-title"
    >
      <div className="relative flex max-h-[92dvh] w-full max-w-[490px] flex-col overflow-hidden rounded-2xl border-2 border-[#e5b97d] bg-[#fff9ee] text-[#2b1409] shadow-2xl">
        {/* Cabecera visual cálida */}
        <div
          className={`relative shrink-0 bg-gradient-to-br ${current.accentFrom} ${current.accentTo} px-4 pb-4 pt-3.5 text-[#fffaf0] sm:px-5`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-black/28 px-2.5 py-1 text-[10px] font-black tracking-wider text-[#fde68a]">
              <Sparkles className="h-3.5 w-3.5 text-[#fbbf24]" />
              <span>{current.badge}</span>
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap();
                  onClose();
                }}
                className="min-h-[36px] cursor-pointer rounded-lg border border-white/25 bg-black/22 px-2.5 py-1 text-[11px] font-extrabold text-[#fff7e6] transition-colors hover:bg-black/38"
              >
                {isEn ? 'Skip' : 'Saltar'}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap();
                  onClose();
                }}
                aria-label={isEn ? 'Close tutorial' : 'Cerrar guía'}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-white/25 bg-black/22 text-[#fff7e6] transition-colors hover:bg-black/38"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-3.5 flex items-center gap-3.5">
            <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#fde68a]/50 bg-black/26 shadow-inner">
              <PrimaryIcon className="h-7 w-7 text-[#fde68a]" />
              <span className="absolute -bottom-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-lg border border-[#fde68a]/60 bg-[#2b1409] text-[#fbbf24] shadow">
                <SecondaryIcon className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="min-w-0">
              <h2
                id="quick-onboarding-title"
                className="text-lg font-black leading-tight tracking-tight text-white sm:text-xl"
              >
                {current.title}
              </h2>
              {/* Indicador de 3 pasos interactivo */}
              <div className="mt-2 flex items-center gap-1.5">
                {[0, 1, 2].map((idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap();
                      setStep(idx);
                    }}
                    aria-label={`${isEn ? 'Go to step' : 'Ir al paso'} ${idx + 1}`}
                    className={`h-2 cursor-pointer rounded-full transition-all ${
                      idx === step
                        ? 'w-8 bg-[#fde68a]'
                        : idx < step
                          ? 'w-4 bg-[#fde68a]/65'
                          : 'w-4 bg-white/30 hover:bg-white/45'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Contenido principal desplazable */}
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">
          <p className="text-sm font-semibold leading-relaxed text-[#432312]">
            {current.body}
          </p>

          {/* Tarjeta rápida de etiqueta #0000 en el Paso 3 */}
          {step === 2 && (
            <div className="mt-3.5 flex items-center justify-between gap-2 rounded-xl border border-[#b7e4c7] bg-[#ecfdf5] px-3 py-2.5">
              <div className="min-w-0">
                <div className="text-[10px] font-black uppercase tracking-wider text-[#047857]">
                  {isEn ? 'Your Personal Chef Tag' : 'Tu Etiqueta Personal de Chef'}
                </div>
                <div className="truncate font-mono text-sm font-black text-[#064e3b]">
                  {displayTag}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleCopyTag()}
                className="flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[#059669] px-3 py-1.5 text-xs font-extrabold text-white shadow-xs transition-colors hover:bg-[#047857]"
              >
                {copiedTag ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>
                  {copiedTag
                    ? isEn
                      ? 'Copied!'
                      : '¡Copiado!'
                    : isEn
                      ? 'Copy Tag'
                      : 'Copiar'}
                </span>
              </button>
            </div>
          )}

          {/* Resumen de escalera de liga en el Paso 2 */}
          {step === 1 && (
            <div className="mt-3.5 flex items-center justify-between gap-1 rounded-xl border border-[#f2d09b] bg-[#fff4de] px-3 py-2 text-[11px] font-extrabold text-[#7c3d12]">
              <span>Masa Madre</span>
              <span className="text-[#c27b38]">→</span>
              <span>Hornero</span>
              <span className="text-[#c27b38]">→</span>
              <span>Maestro</span>
              <span className="text-[#c27b38]">→</span>
              <span className="inline-flex items-center gap-1 text-[#b45309]">
                <Crown className="h-3.5 w-3.5 text-[#d97706]" />
                {isEn ? 'Elite' : 'Élite'}
              </span>
            </div>
          )}

          {/* 3 puntos clave de la tarjeta actual */}
          <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {current.highlights.map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-[#ecd2ad] bg-[#fff4e0]/80 p-2.5"
              >
                <div className="text-xs font-black text-[#2b1409]">{item.label}</div>
                <div className="mt-0.5 text-[11px] font-medium leading-snug text-[#6c4427]">
                  {item.desc}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Barra inferior con controles táctiles >= 44px */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#e8caa0] bg-[#fff3dc] px-4 py-3 sm:px-5">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap();
                setStep((prev) => Math.max(0, prev - 1));
              }}
              className="flex min-h-[44px] cursor-pointer items-center gap-1 rounded-xl border border-[#d9b382] bg-[#fffcf5] px-3.5 py-2 text-xs font-extrabold text-[#5c361d] transition-colors hover:bg-[#ffecd0]"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>{isEn ? 'Back' : 'Anterior'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap();
                onClose();
              }}
              className="min-h-[44px] cursor-pointer rounded-xl border border-[#d9b382] bg-[#fffcf5] px-3.5 py-2 text-xs font-extrabold text-[#6b4228] transition-colors hover:bg-[#ffecd0]"
            >
              {isEn ? 'Skip Guide' : 'Omitir'}
            </button>
          )}

          <div className="flex items-center gap-2">
            {step === 2 && onOpenLeague && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiStart();
                  onClose();
                  onOpenLeague();
                }}
                className="flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#d97706] bg-[#fef3c7] px-3.5 py-2 text-xs font-black text-[#92400e] transition-colors hover:bg-[#fde68a]"
              >
                <Zap className="h-4 w-4 text-[#d97706]" />
                <span>{isEn ? 'Open League' : 'Ir a Liga'}</span>
              </button>
            )}

            {step < 2 ? (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap();
                  setStep((prev) => Math.min(2, prev + 1));
                }}
                className="flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#ea580c] to-[#b45309] px-5 py-2 text-xs font-black text-white shadow-sm transition-colors hover:from-[#f97316] hover:to-[#c2410c]"
              >
                <span>{isEn ? 'Next' : 'Siguiente'}</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiStart();
                  onClose();
                }}
                className="flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#10b981] to-[#047857] px-5 py-2 text-xs font-black text-white shadow-sm transition-colors hover:from-[#14c98d] hover:to-[#058c65]"
              >
                <Flame className="h-4 w-4" />
                <span>{isEn ? "Let's Bake!" : '¡A hornear!'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
