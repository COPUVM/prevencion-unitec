/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Check, AlertCircle, RefreshCw, HeartPulse } from 'lucide-react';
import type { ProfileDraft } from '../types/calendar.ts';
import type { ProfileValidationErrors } from '../utils/preventiveEngine.ts';

interface ProfileFormProps {
  profile: ProfileDraft;
  onChange: (updated: ProfileDraft) => void;
  onGenerate: () => void;
  isGenerating?: boolean;
  errors?: ProfileValidationErrors;
  hasPendingChanges?: boolean;
}

const COMMON_TIMEZONES = [
  'America/Mexico_City',
  'America/Monterrey',
  'America/Tijuana',
  'America/Bogota',
  'America/Lima',
  'America/Buenos_Aires',
  'America/Santiago',
  'America/Los_Angeles',
  'America/New_York',
  'Europe/Madrid',
  'UTC',
];

const ACTION_FACTORS: Array<{
  key: keyof ProfileDraft['riskFactors'];
  label: string;
  icon: string;
}> = [
  { key: 'smoking', label: 'Fumo', icon: '🚬' },
  { key: 'vaping', label: 'Vapeo', icon: '💨' },
  {
    key: 'alcohol',
    label: 'Bebo alcohol al menos una vez a la semana',
    icon: '🍷',
  },
  {
    key: 'ultraprocessed',
    label: 'Ingiero alimentos ultraprocesados (como papitas, pan, dulces) al menos una vez al día',
    icon: '🥨',
  },
];

export const ProfileForm: React.FC<ProfileFormProps> = ({
  profile,
  onChange,
  onGenerate,
  isGenerating,
  errors = {},
  hasPendingChanges = false,
}) => {
  const toggleRisk = (key: keyof ProfileDraft['riskFactors']) => {
    onChange({
      ...profile,
      riskFactors: {
        ...profile.riskFactors,
        [key]: !profile.riskFactors[key],
      },
    });
  };

  return (
    <section
      aria-labelledby="profile-form-heading"
      className="bg-white border border-[#D0D7DE] rounded-md p-5 sm:p-7"
    >
      {/* Header */}
      <div className="pb-4 border-b border-[#E5E7EB]">
        <h2 id="profile-form-heading" className="text-lg font-bold text-[#003865] tracking-tight">
          Tus datos
        </h2>
        <p className="text-xs sm:text-sm text-[#4B5563] mt-0.5">
          Los campos marcados con <span className="text-[#C25E00] font-semibold">*</span> son obligatorios.
        </p>
      </div>

      {/* Row 1: Edad, Sexo, Zona horaria */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-8 py-5 border-b border-[#E5E7EB] items-start">
        {/* Edad */}
        <div className="flex flex-col">
          <div className="flex items-baseline justify-between gap-2 mb-2.5">
            <label htmlFor="age-range" className="text-sm font-semibold text-[#111827]">
              Edad <span className="text-[#C25E00]">*</span>
            </label>
            <span
              className={`text-sm tabular-nums ${
                profile.age
                  ? 'font-bold text-[#003865]'
                  : 'font-normal text-[#57606A]'
              }`}
            >
              {profile.age ? `${profile.age} años` : 'Sin seleccionar'}
            </span>
          </div>
          <div className="min-h-[42px] flex items-center">
            <input
              id="age-range"
              type="range"
              min="18"
              max="95"
              value={profile.age || '18'}
              aria-valuetext={profile.age ? `${profile.age} años` : 'Sin seleccionar'}
              aria-invalid={Boolean(errors.age)}
              onPointerDown={() => {
                if (!profile.age) {
                  onChange({ ...profile, age: '18' });
                }
              }}
              onChange={(e) => onChange({ ...profile, age: e.target.value })}
              className={`clinical-slider ${profile.age ? '' : 'clinical-slider-empty'}`}
            />
          </div>
          <div className="flex justify-between text-xs text-[#57606A] tabular-nums">
            <span>18 años</span>
            <span>95 años</span>
          </div>
          {errors.age && (
            <p role="alert" className="text-xs font-medium text-[#B42318] mt-2 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{errors.age}</span>
            </p>
          )}
        </div>

        {/* Sexo */}
        <div role="group" aria-labelledby="gender-group-label" className="flex flex-col">
          <span id="gender-group-label" className="text-sm font-semibold text-[#111827] mb-2.5">
            Sexo <span className="text-[#C25E00]">*</span>
          </span>
          <div
            className={`grid grid-cols-2 rounded border overflow-hidden divide-x ${
              errors.gender
                ? 'border-[#B42318] divide-[#B42318]'
                : 'border-[#9CA3AF] divide-[#9CA3AF]'
            }`}
          >
            <button
              type="button"
              onClick={() => onChange({ ...profile, gender: 'female' })}
              aria-pressed={profile.gender === 'female'}
              className={`min-h-[42px] px-3 py-2 text-sm font-semibold transition-all duration-150 active:scale-[0.98] cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#003865] ${
                profile.gender === 'female'
                  ? 'bg-[#005596] text-white'
                  : 'bg-white text-[#1F2937] hover:bg-[#F0F6FC] hover:text-[#005596]'
              }`}
            >
              Femenino
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...profile, gender: 'male' })}
              aria-pressed={profile.gender === 'male'}
              className={`min-h-[42px] px-3 py-2 text-sm font-semibold transition-all duration-150 active:scale-[0.98] cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#003865] ${
                profile.gender === 'male'
                  ? 'bg-[#005596] text-white'
                  : 'bg-white text-[#1F2937] hover:bg-[#F0F6FC] hover:text-[#005596]'
              }`}
            >
              Masculino
            </button>
          </div>
          {errors.gender && (
            <p role="alert" className="text-xs font-medium text-[#B42318] mt-2 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{errors.gender}</span>
            </p>
          )}
        </div>

        {/* Zona horaria */}
        <div className="flex flex-col">
          <label htmlFor="timezone-select" className="text-sm font-semibold text-[#111827] mb-2.5">
            Zona horaria
          </label>
          <select
            id="timezone-select"
            value={profile.timeZone}
            onChange={(e) => onChange({ ...profile, timeZone: e.target.value })}
            className="w-full min-h-[42px] bg-white border border-[#9CA3AF] rounded px-3 py-2 text-sm text-[#111827] focus-visible:outline-2 focus-visible:outline-[#006FBA] focus:border-[#006FBA]"
          >
            {!COMMON_TIMEZONES.includes(profile.timeZone) && (
              <option value={profile.timeZone}>{profile.timeZone} (Detectada)</option>
            )}
            {COMMON_TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Row 2: Actividad física semanal */}
      <div role="group" aria-labelledby="activity-group-label" className="py-5 border-b border-[#E5E7EB]">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-4 mb-3">
          <div>
            <span id="activity-group-label" className="block text-sm font-semibold text-[#111827]">
              Nivel de actividad física semanal <span className="text-[#C25E00]">*</span>
            </span>
            <p className="text-xs text-[#4B5563] mt-0.5">
              La OMS considera sedentarismo realizar menos de 150 minutos (2.5 horas) a la semana.
            </p>
          </div>
          {profile.isSedentary !== null && (
            <span
              className={`text-xs font-semibold shrink-0 ${
                profile.isSedentary ? 'text-[#B45309]' : 'text-[#047857]'
              }`}
            >
              {profile.isSedentary ? 'Clasificación: sedentarismo' : 'Clasificación: nivel saludable'}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onChange({ ...profile, isSedentary: true })}
            aria-pressed={profile.isSedentary === true}
            className={`px-4 py-3 rounded-md border text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-xs active:translate-y-0 active:scale-[0.99] cursor-pointer flex items-center justify-between gap-4 min-h-[54px] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#003865] ${
              profile.isSedentary === true
                ? 'bg-[#FDF6EE] border-[#C25E00] ring-1 ring-[#C25E00]'
                : errors.isSedentary
                ? 'bg-[#FEF3F2] border-[#B42318] hover:bg-[#FEE4E2]/60'
                : 'bg-white border-[#C5CCD4] hover:border-[#006FBA]/60 hover:bg-[#F9FAFB]'
            }`}
          >
            <div>
              <div className="text-sm font-semibold text-[#111827]">
                Menos de 2.5 horas a la semana
              </div>
              <div className="text-xs text-[#4B5563] mt-0.5 tabular-nums">
                Menos de 150 min/sem · Se considera sedentario
              </div>
            </div>
            <span
              aria-hidden="true"
              className={`h-5 w-5 rounded-full flex items-center justify-center shrink-0 border transition-colors duration-150 ${
                profile.isSedentary === true
                  ? 'bg-[#C25E00] border-[#C25E00] text-white'
                  : 'border-[#6B7280] bg-white'
              }`}
            >
              {profile.isSedentary === true && <Check className="w-3 h-3 stroke-[2.5]" />}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onChange({ ...profile, isSedentary: false })}
            aria-pressed={profile.isSedentary === false}
            className={`px-4 py-3 rounded-md border text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-xs active:translate-y-0 active:scale-[0.99] cursor-pointer flex items-center justify-between gap-4 min-h-[54px] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#003865] ${
              profile.isSedentary === false
                ? 'bg-[#F0F6FC] border-[#005596] ring-1 ring-[#005596]'
                : errors.isSedentary
                ? 'bg-[#FEF3F2] border-[#B42318] hover:bg-[#FEE4E2]/60'
                : 'bg-white border-[#C5CCD4] hover:border-[#006FBA]/60 hover:bg-[#F9FAFB]'
            }`}
          >
            <div>
              <div className="text-sm font-semibold text-[#111827]">
                2.5 horas o más a la semana
              </div>
              <div className="text-xs text-[#4B5563] mt-0.5 tabular-nums">
                150+ min/sem de actividad moderada o vigorosa · Moderado-activo
              </div>
            </div>
            <span
              aria-hidden="true"
              className={`h-5 w-5 rounded-full flex items-center justify-center shrink-0 border transition-colors duration-150 ${
                profile.isSedentary === false
                  ? 'bg-[#005596] border-[#005596] text-white'
                  : 'border-[#6B7280] bg-white'
              }`}
            >
              {profile.isSedentary === false && <Check className="w-3 h-3 stroke-[2.5]" />}
            </span>
          </button>
        </div>

        {errors.isSedentary && (
          <p role="alert" className="text-xs font-medium text-[#B42318] mt-2 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{errors.isSedentary}</span>
          </p>
        )}
      </div>

      {/* Row 3: Hábitos (emojis conservados) */}
      <div role="group" aria-labelledby="habits-group-label" className="py-5">
        <span id="habits-group-label" className="block text-sm font-semibold text-[#111827]">
          Selecciona la opción si realizas las siguientes acciones
        </span>
        <p className="text-xs text-[#4B5563] mt-0.5 mb-3">
          Opcional. Si ninguna aplica a ti, déjalas sin marcar.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {ACTION_FACTORS.map(({ key, label, icon }) => {
            const active = profile.riskFactors[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => toggleRisk(key)}
                aria-pressed={active}
                className={`px-4 py-3 rounded-md border text-left flex items-center justify-between gap-3 min-h-[48px] transition-all duration-150 hover:-translate-y-0.5 hover:shadow-xs active:translate-y-0 active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#003865] ${
                  active
                    ? 'bg-[#F0F6FC] border-[#005596] ring-1 ring-[#005596] text-[#111827]'
                    : 'bg-white border-[#C5CCD4] text-[#1F2937] hover:border-[#006FBA]/60 hover:bg-[#F9FAFB]'
                }`}
              >
                <span className="flex items-center gap-3 text-sm leading-snug font-medium">
                  <span className="text-base leading-none shrink-0" aria-hidden="true">
                    {icon}
                  </span>
                  <span>{label}</span>
                </span>
                <span
                  aria-hidden="true"
                  className={`h-5 w-5 rounded-[3px] flex items-center justify-center shrink-0 border transition-colors duration-150 ${
                    active
                      ? 'bg-[#005596] border-[#005596] text-white'
                      : 'border-[#6B7280] bg-white'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Action Footer */}
      <div className="pt-4 border-t border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs sm:text-sm">
          {hasPendingChanges && (
            <p className="text-[#B45309] font-semibold">
              Realizaste cambios · Haz clic en el botón para actualizar tu plan
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onGenerate}
          disabled={isGenerating}
          className="w-full sm:w-auto px-7 py-3 min-h-[44px] rounded-md bg-[#E67700] hover:bg-[#F28411] disabled:opacity-70 text-white text-sm font-bold whitespace-nowrap inline-flex items-center justify-center gap-2 shadow-sm hover:shadow-[0_6px_16px_rgba(230,119,0,0.32)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003865]"
        >
          {isGenerating ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
              <span>Generando plan personalizado...</span>
            </>
          ) : (
            <>
              <HeartPulse className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Quiero mi plan preventivo anual</span>
            </>
          )}
        </button>
      </div>
    </section>
  );
};
