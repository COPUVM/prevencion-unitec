/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef } from 'react';
import type {
  ProfileDraft,
  ScheduledPreventiveStudy,
  UserHealthProfile,
} from './types/calendar.ts';
import {
  generatePreventiveStudyPlan,
  getActiveRiskFactorKeys,
  getRollingMonths,
  createEmptyProfileDraft,
  validateProfileDraft,
  type ProfileValidationErrors,
} from './utils/preventiveEngine.ts';
import { Header } from './components/Header.tsx';
import { ProfileForm } from './components/ProfileForm.tsx';
import { RecommendedStudiesSection } from './components/RecommendedStudiesSection.tsx';
import { MonthDistribution } from './components/MonthDistribution.tsx';
import { ExportCalendarFooter } from './components/ExportCalendarFooter.tsx';
import { EmailModal } from './components/EmailModal.tsx';
import { ClipboardCheck } from 'lucide-react';

interface SubmittedPlanState {
  profile: UserHealthProfile;
  requestDate: Date;
  studies: ScheduledPreventiveStudy[];
}

export default function App() {
  const [draft, setDraft] = useState<ProfileDraft>(() => createEmptyProfileDraft());
  const [showErrors, setShowErrors] = useState(false);
  const [submittedPlan, setSubmittedPlan] = useState<SubmittedPlanState | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const resultsRef = useRef<HTMLDivElement | null>(null);

  const validation = useMemo(() => validateProfileDraft(draft), [draft]);
  const visibleErrors: ProfileValidationErrors = showErrors ? validation.errors : {};

  const hasPendingChanges = useMemo(() => {
    if (!submittedPlan) return false;
    const prev = submittedPlan.profile;
    return (
      String(prev.age) !== draft.age.trim() ||
      prev.gender !== draft.gender ||
      prev.isSedentary !== draft.isSedentary ||
      prev.timeZone !== draft.timeZone ||
      prev.riskFactors.smoking !== draft.riskFactors.smoking ||
      prev.riskFactors.vaping !== draft.riskFactors.vaping ||
      prev.riskFactors.alcohol !== draft.riskFactors.alcohol ||
      prev.riskFactors.ultraprocessed !== draft.riskFactors.ultraprocessed
    );
  }, [draft, submittedPlan]);

  const handleGenerate = () => {
    const check = validateProfileDraft(draft);
    if (!check.profile) {
      setShowErrors(true);
      return;
    }

    setShowErrors(false);
    setIsGenerating(true);
    const validProfile = check.profile;

    setTimeout(() => {
      const now = new Date();
      const generated = generatePreventiveStudyPlan(validProfile, now);
      setSubmittedPlan({
        profile: validProfile,
        requestDate: now,
        studies: generated,
      });
      setIsGenerating(false);
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 50);
    }, 150);
  };

  const rollingMonths = useMemo(() => {
    if (!submittedPlan) return [];
    return getRollingMonths(submittedPlan.requestDate, submittedPlan.profile.timeZone);
  }, [submittedPlan]);

  const events = useMemo(
    () => (submittedPlan ? submittedPlan.studies.map((s) => s.event) : []),
    [submittedPlan]
  );

  const activeFactorsCount = useMemo(
    () => (submittedPlan ? getActiveRiskFactorKeys(submittedPlan.profile).length : 0),
    [submittedPlan]
  );

  const monthsCoveredCount = useMemo(
    () => new Set(events.map((e) => e.start.dateTime.slice(0, 7))).size,
    [events]
  );

  return (
    <div className="min-h-screen bg-[#F4F6F8] text-[#111827] flex flex-col font-sans">
      <Header
        onOpenEmail={() => setIsEmailModalOpen(true)}
        showEmailButton={Boolean(submittedPlan)}
      />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-7 space-y-6">
        {/* Title & Context */}
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="text-2xl sm:text-[28px] font-bold text-[#003865] tracking-tight text-balance leading-tight">
            Plan médico preventivo anual
          </h1>
          <p className="text-sm text-[#4B5563] leading-relaxed">
            Completa tus datos para consultar los estudios y valoraciones recomendados para los próximos 12 meses y agregarlos a tu calendario.
          </p>
        </div>

        {/* Clinical Profile Form */}
        <ProfileForm
          profile={draft}
          onChange={(updatedDraft) => {
            setDraft(updatedDraft);
          }}
          onGenerate={handleGenerate}
          isGenerating={isGenerating}
          errors={visibleErrors}
          hasPendingChanges={hasPendingChanges}
        />

        {!submittedPlan ? (
          <div className="bg-white border border-dashed border-[#006FBA]/40 rounded-md px-6 py-8 sm:px-10 sm:py-9 text-center">
            <div className="mx-auto h-11 w-11 rounded-md bg-[#F0F6FC] border border-[#006FBA]/20 text-[#005596] flex items-center justify-center mb-3">
              <ClipboardCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="text-base font-bold text-[#003865] tracking-tight">
              Tu plan preventivo aparecerá aquí
            </h2>
            <p className="text-sm text-[#4B5563] max-w-lg mx-auto mt-1.5 leading-relaxed">
              Completa tu edad, sexo y nivel de actividad física, selecciona las acciones que realizas y presiona{' '}
              <strong className="font-semibold text-[#C25E00]">«Quiero mi plan preventivo anual»</strong>{' '}
              para calcular tus estudios y calendario personalizado.
            </p>
          </div>
        ) : (
          <div ref={resultsRef} className="space-y-12 scroll-mt-6">
            {/* Two-column flat summary strip (keeps only Factores Evaluados Activos & Meses con Citas) */}
            <dl className="grid grid-cols-1 sm:grid-cols-2 bg-white border border-[#D0D7DE] rounded-md divide-y sm:divide-y-0 sm:divide-x divide-[#D0D7DE]">
              <div className="px-6 py-5 flex items-baseline justify-between gap-4">
                <dt className="text-sm font-medium text-[#4B5563]">
                  Factores evaluados activos
                </dt>
                <dd className="text-2xl sm:text-3xl font-bold tabular-nums text-[#003865]">
                  {activeFactorsCount}{' '}
                  <span className="text-sm font-normal text-[#57606A]">de 5</span>
                </dd>
              </div>

              <div className="px-6 py-5 flex items-baseline justify-between gap-4">
                <dt className="text-sm font-medium text-[#4B5563]">
                  Meses con citas
                </dt>
                <dd className="text-2xl sm:text-3xl font-bold tabular-nums text-[#003865]">
                  {monthsCoveredCount}{' '}
                  <span className="text-sm font-normal text-[#57606A]">de 12</span>
                </dd>
              </div>
            </dl>

            {/* 1. Clinical record list of recommended studies */}
            <section aria-labelledby="recommended-studies-heading">
              <RecommendedStudiesSection studies={submittedPlan.studies} />
            </section>

            {/* 2. 12-month flat calendar grid */}
            <section aria-labelledby="annual-schedule-heading">
              <MonthDistribution events={events} rollingMonths={rollingMonths} />
            </section>

            {/* 3. Calendar export panel */}
            <section aria-labelledby="export-calendar-heading">
              <ExportCalendarFooter
                events={events}
                profile={submittedPlan.profile}
                requestDate={submittedPlan.requestDate}
              />
            </section>
          </div>
        )}
      </main>

      <footer className="border-t border-[#D0D7DE] bg-white py-6 mt-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between flex-wrap gap-2 text-xs text-[#57606A]">
          <span className="font-semibold text-[#003865]">Prevención UNITEC</span>
          <span>Plan médico preventivo anual</span>
        </div>
      </footer>

      {submittedPlan && (
        <EmailModal
          isOpen={isEmailModalOpen}
          onClose={() => setIsEmailModalOpen(false)}
          profile={submittedPlan.profile}
          events={events}
        />
      )}
    </div>
  );
}
