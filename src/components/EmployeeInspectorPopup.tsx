import React from 'react';
import { ArrowUpCircle, X } from 'lucide-react';
import {
  BakeryCoinIcon,
  CashierBellIcon,
  ChefToqueIcon,
  GoldenCrumbIcon,
} from './BakeryIcons';
import {
  BAKER_UNIFORM_STYLES,
  BakerUniformStyleId,
  getBakerGoldenChancePct,
  getBakerSecondsPerBread,
  getBakerTrayExtraBreads,
  getCashierQueuePatienceBonusPct,
  getCashierServeSeconds,
  getCashierTipBonusPct,
  getPrincipalSkillUpgradeCost,
  MAX_PRINCIPAL_SKILL_LEVEL,
  PrincipalBakerId,
} from '../data/expansionV11';
import { useLanguage } from '../i18n/LanguageContext';
import { BakerySnapshot } from '../types/bakery';

interface EmployeeInspectorPopupProps {
  employeeId: PrincipalBakerId;
  anchor: { x: number; y: number } | null;
  snapshot: BakerySnapshot;
  onUpgradeSkill: (
    employeeId: PrincipalBakerId,
    skill: 'speedLevel' | 'carryLevel' | 'charismaLevel',
  ) => void;
  onSetUniform: (employeeId: PrincipalBakerId, style: BakerUniformStyleId) => void;
  onClose: () => void;
}

export const EmployeeInspectorPopup: React.FC<EmployeeInspectorPopupProps> = ({
  employeeId,
  anchor,
  snapshot,
  onUpgradeSkill,
  onSetUniform,
  onClose,
}) => {
  const { lang, text } = useLanguage();
  const profile = snapshot.principalBakers[employeeId];
  if (!profile) return null;

  const isBaker = employeeId === 'master_baker';
  const title = isBaker
    ? lang === 'en'
      ? 'Oven Baker (3D)'
      : 'Panadero de Hornos (3D)'
    : lang === 'en'
      ? 'Cashier / Receptionist (3D)'
      : 'Cajero / Recepcionista (3D)';

  const liveSummary = isBaker
    ? `${getBakerSecondsPerBread(profile.speedLevel).toFixed(2)}s/${lang === 'en' ? 'loaf' : 'pan'} · +${getBakerTrayExtraBreads(profile.carryLevel)} ${lang === 'en' ? 'tray' : 'charola'} · ${getBakerGoldenChancePct(profile.charismaLevel)}% ${lang === 'en' ? 'gold' : 'oro'}`
    : `${getCashierServeSeconds(profile.speedLevel).toFixed(2)}s/${lang === 'en' ? 'guest' : 'cliente'} · +${getCashierTipBonusPct(profile.charismaLevel)}% ${lang === 'en' ? 'tips' : 'propinas'} · +${getCashierQueuePatienceBonusPct(profile.carryLevel)}% ${lang === 'en' ? 'queue' : 'fila'}`;

  const skillRows: Array<{
    key: 'speedLevel' | 'carryLevel' | 'charismaLevel';
    labelEs: string;
    labelEn: string;
    descEs: string;
    descEn: string;
    effectValue: string;
  }> = isBaker
    ? [
        {
          key: 'speedLevel',
          labelEs: 'Velocidad de Horneado',
          labelEn: 'Baking Speed',
          descEs: '1.50s → 0.40s por pan (escala con 2x/3x)',
          descEn: '1.50s → 0.40s per loaf (scales with 2x/3x)',
          effectValue: `${getBakerSecondsPerBread(profile.speedLevel).toFixed(2)}s`,
        },
        {
          key: 'carryLevel',
          labelEs: 'Capacidad de Charola',
          labelEn: 'Tray Capacity',
          descEs: '+1 (Nv.2–5) o +2 (Nv.6+) panes extra por tanda',
          descEn: '+1 (Lv.2–5) or +2 (Lv.6+) extra loaves/batch',
          effectValue: `+${getBakerTrayExtraBreads(profile.carryLevel)}`,
        },
        {
          key: 'charismaLevel',
          labelEs: 'Maestro Artesano',
          labelEn: 'Master Artisan',
          descEs: 'Probabilidad de Pan Dorado (+50% valor)',
          descEn: 'Golden Bread chance (+50% sale value)',
          effectValue: `${getBakerGoldenChancePct(profile.charismaLevel)}%`,
        },
      ]
    : [
        {
          key: 'speedLevel',
          labelEs: 'Velocidad de Cobro',
          labelEn: 'Checkout Speed',
          descEs: '1.50s → 0.40s por cliente (escala con 2x/3x)',
          descEn: '1.50s → 0.40s per guest (scales with 2x/3x)',
          effectValue: `${getCashierServeSeconds(profile.speedLevel).toFixed(2)}s`,
        },
        {
          key: 'charismaLevel',
          labelEs: 'Carisma / Propinas',
          labelEn: 'Charisma / Tips',
          descEs: 'Aumenta la propina extra en cada cobro',
          descEn: 'Increases extra tip % per checkout',
          effectValue: `+${getCashierTipBonusPct(profile.charismaLevel)}%`,
        },
        {
          key: 'carryLevel',
          labelEs: 'Eficiencia de Fila',
          labelEn: 'Queue Efficiency',
          descEs: 'Aumenta paciencia de clientes esperando',
          descEn: 'Boosts waiting customer patience',
          effectValue: `+${getCashierQueuePatienceBonusPct(profile.carryLevel)}%`,
        },
      ];

  const totalLevel = profile.speedLevel + profile.carryLevel + profile.charismaLevel;
  const maxTotalLevel = MAX_PRINCIPAL_SKILL_LEVEL * 3;
  const taskLabel = isBaker
    ? snapshot.staffVisualState.bakerTask === 'baking'
      ? lang === 'en'
        ? 'Baking in oven'
        : 'Horneando'
      : snapshot.staffVisualState.bakerTask === 'restocking'
        ? lang === 'en'
          ? 'Restocking display'
          : 'Abasteciendo'
        : snapshot.staffVisualState.bakerTask === 'sitting'
          ? lang === 'en'
            ? 'Resting'
            : 'Descansando'
          : lang === 'en'
            ? 'Standby'
            : 'En espera'
    : snapshot.staffVisualState.cashierTask === 'counter'
      ? lang === 'en'
        ? 'At register'
        : 'Cobrando'
      : snapshot.staffVisualState.cashierTask === 'delivering'
        ? lang === 'en'
          ? 'Serving table'
          : 'Sirviendo mesa'
        : lang === 'en'
          ? 'Standby'
          : 'En espera';

  const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 760;
  const cardW = Math.min(296, vw - 20);
  const cardH = Math.min(285, Math.max(180, vh - 114));

  let left = Math.round((vw - cardW) / 2);
  let top = Math.round(vh - cardH - 64);
  if (anchor) {
    left = Math.round(anchor.x - cardW / 2);
    top = Math.round(anchor.y - cardH - 18);
    if (top < 64) {
      top = Math.round(anchor.y + 18);
    }
  }
  left = Math.max(10, Math.min(vw - cardW - 10, left));
  top = Math.max(54, Math.min(vh - cardH - 44, top));

  return (
    <div
      className="bakery-scroll pointer-events-auto fixed z-30 max-h-[calc(100dvh-96px)] overflow-y-auto rounded-2xl border-2 border-[#f4ba54] bg-[#4a200e] p-2.5 text-[#fff9ef] shadow-[0_12px_30px_rgba(24,8,2,0.58)]"
      style={{ left, top, width: cardW }}
    >
      <div className="flex items-start justify-between gap-1.5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold text-[#ffd54f]">
            {isBaker ? (
              <ChefToqueIcon strokeWidth={2} className="h-3.5 w-3.5 shrink-0 text-[#fbbf24]" />
            ) : (
              <CashierBellIcon strokeWidth={2} className="h-3.5 w-3.5 shrink-0 text-[#60a5fa]" />
            )}
            <span className="truncate">{title}</span>
            <span className="font-mono-tabular shrink-0 rounded bg-[#78350f] px-1 py-0.25 text-[9px] font-extrabold text-[#fef08a]">
              {lang === 'en' ? 'Lv.' : 'Nv.'} {totalLevel}/{maxTotalLevel}
            </span>
            <span className="shrink-0 rounded bg-[#0e7490]/85 px-1 py-0.25 text-[9px] font-extrabold text-[#cffafe]">
              {taskLabel}
            </span>
          </div>
          <div className="font-mono-tabular mt-0.5 inline-flex items-center gap-1 rounded bg-[#065f46]/85 px-1.5 py-0.5 text-[9.5px] font-bold text-[#a7f3d0]">
            <GoldenCrumbIcon strokeWidth={2} className="h-3 w-3 shrink-0 text-[#fbbf24]" />
            <span>{liveSummary}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 cursor-pointer rounded-md p-1 text-[#f6d9b3] hover:bg-white/15"
          aria-label={text.common.close}
        >
          <X strokeWidth={2} className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* 3 Mejoras individuales con monedas (Nv. 1..10) */}
      <div className="mt-2 space-y-1.5">
        {skillRows.map((row) => {
          const lv = profile[row.key];
          const cost = getPrincipalSkillUpgradeCost(lv);
          const maxed = cost === null || lv >= MAX_PRINCIPAL_SKILL_LEVEL;
          const canBuy = !maxed && snapshot.money >= (cost ?? 0);
          return (
            <div
              key={row.key}
              className="flex items-center justify-between gap-2 rounded-xl border border-[#f4ba54]/30 bg-[#361608]/80 px-2 py-1"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-[10.5px] font-extrabold text-[#fef3c7]">
                    {lang === 'en' ? row.labelEn : row.labelEs}
                  </span>
                  <span className="font-mono-tabular shrink-0 rounded bg-[#78350f] px-1 text-[9px] font-extrabold text-[#fde047]">
                    {lang === 'en' ? 'Lv' : 'Nv'}.{lv}/{MAX_PRINCIPAL_SKILL_LEVEL}
                  </span>
                  <span className="font-mono-tabular shrink-0 text-[9.5px] font-extrabold text-[#6ee7b7]">
                    {row.effectValue}
                  </span>
                </div>
                <div className="truncate text-[9px] text-[#f6d9b3]/85">
                  {lang === 'en' ? row.descEn : row.descEs}
                </div>
              </div>
              <button
                type="button"
                disabled={maxed || !canBuy}
                onClick={() => onUpgradeSkill(employeeId, row.key)}
                className={`flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-extrabold transition-colors ${
                  maxed
                    ? 'cursor-default border border-[#fde047]/40 bg-[#78350f] text-[#fef08a]'
                    : canBuy
                      ? 'cursor-pointer bg-gradient-to-b from-[#fbbf24] to-[#d97706] text-[#2b1105] hover:from-[#fcd34d] hover:to-[#b45309]'
                      : 'cursor-not-allowed bg-black/35 text-[#f6d9b3]/45'
                }`}
              >
                {maxed ? (
                  <span>{lang === 'en' ? 'MAX' : 'MÁX'}</span>
                ) : (
                  <>
                    <ArrowUpCircle strokeWidth={2} className="h-3 w-3 shrink-0" />
                    <BakeryCoinIcon strokeWidth={2} className="h-3 w-3 shrink-0" />
                    <span className="font-mono-tabular">${cost}</span>
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Selector rápido de uniforme 3D */}
      <div className="mt-2 flex flex-wrap items-center gap-1 border-t border-[#f4ba54]/25 pt-1.5">
        <span className="text-[9.5px] font-bold text-[#f6d9b3]">
          {lang === 'en' ? 'Uniform:' : 'Uniforme:'}
        </span>
        {BAKER_UNIFORM_STYLES.map((st) => {
          const active = profile.uniformStyle === st.id;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => onSetUniform(employeeId, st.id)}
              title={lang === 'en' ? st.nameEn : st.nameEs}
              className={`flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 text-[9px] font-bold transition-colors ${
                active
                  ? 'bg-[#fbbf24] text-[#2b1105]'
                  : 'bg-white/10 text-[#fef3c7] hover:bg-white/20'
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full border border-black/30"
                style={{ backgroundColor: st.swatchHex }}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};
