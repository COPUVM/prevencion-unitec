/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import type { ScheduledPreventiveStudy } from '../types/calendar.ts';

interface RecommendedStudiesSectionProps {
  studies: ScheduledPreventiveStudy[];
}

const MONTH_SHORT = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

export const RecommendedStudiesSection: React.FC<RecommendedStudiesSectionProps> = ({
  studies,
}) => {
  const orderedStudies = useMemo(
    () =>
      [...studies].sort((a, b) =>
        a.event.start.dateTime.localeCompare(b.event.start.dateTime)
      ),
    [studies]
  );

  return (
    <div className="space-y-4">
      <div>
        <h2
          id="recommended-studies-heading"
          className="text-xl font-bold text-[#003865] tracking-tight"
        >
          Estudios preventivos recomendados
        </h2>
        <p className="text-sm text-[#4B5563] mt-1">
          Qué revisarte y cómo prepararte según los datos que ingresaste, en orden cronológico.
        </p>
      </div>

      <div className="bg-white border border-[#D0D7DE] rounded-md divide-y divide-[#D8DEE4]">
        {orderedStudies.map((study) => {
          const yearStr = study.event.start.dateTime.slice(0, 4);
          const monthIdx = parseInt(study.event.start.dateTime.slice(5, 7), 10) - 1;
          const dayNum = parseInt(study.event.start.dateTime.slice(8, 10), 10);
          const timeStr = study.event.start.dateTime.slice(11, 16);
          const isMedical = study.event.colorId === '11';

          return (
            <article
              key={study.matrixId}
              className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-8 p-5 sm:p-6"
            >
              {/* Date, category & trigger metadata column */}
              <div className="md:col-span-3 flex flex-col gap-1">
                <div className="text-sm font-semibold text-[#003865] tabular-nums">
                  {dayNum} {MONTH_SHORT[monthIdx] || ''} {yearStr}
                </div>
                <div className="text-xs text-[#57606A] tabular-nums">
                  {timeStr} hrs{' '}
                  <span aria-hidden="true">·</span>{' '}
                  <span
                    className={`font-semibold ${
                      isMedical ? 'text-[#005596]' : 'text-[#B45309]'
                    }`}
                  >
                    {study.categoryTag}
                  </span>
                </div>
                {study.matchedReasons.length > 0 && (
                  <p className="text-xs text-[#57606A] mt-1.5 leading-relaxed">
                    Motivo: {study.matchedReasons.join(' · ')}
                  </p>
                )}
              </div>

              {/* Clinical study description & preparation column */}
              <div className="md:col-span-9 space-y-2">
                <h3 className="text-base font-bold text-[#111827] leading-snug">
                  {study.event.summary}
                </h3>
                <p className="text-sm text-[#374151] leading-relaxed max-w-[68ch]">
                  {study.description}
                </p>
                <p className="text-sm text-[#374151] leading-relaxed max-w-[68ch] pt-2.5 border-t border-[#EAEEF2]">
                  <span className="font-semibold text-[#111827]">
                    Preparación previa:{' '}
                  </span>
                  {study.preparation}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
