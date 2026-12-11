/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import type { GoogleCalendarEvent } from '../types/calendar.ts';
import type { RollingMonthSlot } from '../utils/preventiveEngine.ts';
import { getRollingMonths } from '../utils/preventiveEngine.ts';

interface MonthDistributionProps {
  events: GoogleCalendarEvent[];
  rollingMonths?: RollingMonthSlot[];
}

const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export const MonthDistribution: React.FC<MonthDistributionProps> = ({
  events,
  rollingMonths,
}) => {
  const slots = rollingMonths && rollingMonths.length === 12 ? rollingMonths : getRollingMonths();
  const monthMap: Record<string, GoogleCalendarEvent[]> = {};

  slots.forEach((slot) => {
    const key = `${slot.year}-${slot.month.toString().padStart(2, '0')}`;
    monthMap[key] = [];
  });

  events.forEach((ev) => {
    const key = ev.start.dateTime.slice(0, 7);
    if (monthMap[key]) {
      monthMap[key].push(ev);
    }
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2
            id="annual-schedule-heading"
            className="text-xl font-bold text-[#003865] tracking-tight"
          >
            Tu agenda para los próximos 12 meses
          </h2>
          <p className="text-sm text-[#4B5563] mt-1">
            Fechas sugeridas a partir de hoy.
          </p>
        </div>

        <div className="flex items-center gap-5 text-xs font-medium text-[#374151] flex-wrap">
          <span className="inline-flex items-center gap-2">
            <span className="w-3 h-1 bg-[#005596] inline-block shrink-0" aria-hidden="true" />
            Estudios clínicos y vacunas
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-3 h-1 bg-[#C25E00] inline-block shrink-0" aria-hidden="true" />
            Valoraciones preventivas
          </span>
        </div>
      </div>

      {/* Hairline-divided 12-month printed chart grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-px bg-[#D0D7DE] border border-[#D0D7DE] rounded-md overflow-hidden">
        {slots.map((slot) => {
          const monthName = MONTH_NAMES[slot.month - 1];
          const key = `${slot.year}-${slot.month.toString().padStart(2, '0')}`;
          const monthEvents = monthMap[key] || [];
          const hasEvents = monthEvents.length > 0;

          return (
            <div
              key={key}
              className={`p-4 flex flex-col min-h-[124px] ${
                hasEvents ? 'bg-white' : 'bg-[#F8FAFB]'
              }`}
            >
              <h3
                className={`text-sm tabular-nums pb-2 border-b ${
                  hasEvents
                    ? 'font-semibold text-[#003865] border-[#E5E7EB]'
                    : 'font-medium text-[#57606A] border-[#EAEEF2]'
                }`}
              >
                {monthName} {slot.year}
              </h3>

              {hasEvents ? (
                <ul className="divide-y divide-[#EAEEF2] mt-1">
                  {monthEvents.map((ev, i) => {
                    const dayNum = parseInt(ev.start.dateTime.slice(8, 10), 10);
                    const isMedical = ev.colorId === '11';

                    return (
                      <li key={ev.id || i} className="py-2.5 first:pt-2 last:pb-0">
                        <div className="text-xs tabular-nums text-[#57606A] flex items-center gap-1.5">
                          <span className="font-medium text-[#111827]">Día {dayNum}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`font-semibold ${
                              isMedical ? 'text-[#005596]' : 'text-[#B45309]'
                            }`}
                          >
                            {isMedical ? 'Estudio' : 'Valoración'}
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-[#111827] leading-snug mt-1">
                          {ev.summary}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-xs text-[#6B7280] mt-3">Sin citas</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
