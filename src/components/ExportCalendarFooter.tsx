/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import type { GoogleCalendarEvent, UserHealthProfile } from '../types/calendar.ts';
import {
  generateIcsContent,
  downloadStringAsFile,
  copyToClipboardSafe,
  generateGoogleCalendarWebLink,
  generateGoogleCalendarSubscribeLink,
  generateOutlookSubscribeLink,
  generateOutlookEventWebLink,
  isMobileDevice,
  type OutlookAccountType,
} from '../utils/exportCalendar.ts';
import { buildCalendarFeedPath, buildCalendarFeedUrl } from '../utils/calendarFeed.ts';
import { Download, Check, ExternalLink, Copy, ChevronDown, ChevronUp } from 'lucide-react';

interface ExportCalendarFooterProps {
  events: GoogleCalendarEvent[];
  profile?: UserHealthProfile;
  requestDate?: Date;
}

type CalendarProvider = 'google' | 'apple' | 'outlook';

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

const GoogleCalendarMark: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
    <rect x="3" y="4" width="18" height="17" rx="2" fill="#FFFFFF" stroke="#4285F4" strokeWidth="1.8" />
    <path d="M3 9h18" stroke="#4285F4" strokeWidth="1.8" />
    <path d="M8 2.5v3M16 2.5v3" stroke="#EA4335" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M9.5 14.5h5" stroke="#34A853" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M12 12v5" stroke="#FBBC05" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const AppleMark: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0 fill-[#111827]" aria-hidden="true">
    <path d="M16.365 12.64c-.022-2.208 1.804-3.272 1.886-3.324-1.03-1.504-2.63-1.71-3.195-1.734-1.353-.14-2.654.804-3.341.804-.699 0-1.762-.787-2.905-.765-1.483.022-2.861.87-3.621 2.199-1.555 2.694-.396 6.674 1.104 8.858.742 1.069 1.617 2.264 2.767 2.222 1.117-.046 1.537-.716 2.887-.716 1.341 0 1.728.716 2.902.692 1.201-.02 1.958-1.08 2.687-2.154.859-1.246 1.208-2.46 1.227-2.523-.027-.011-2.337-.897-2.398-3.559zM14.17 6.156c.604-.742 1.015-1.763.903-2.796-.873.037-1.946.588-2.569 1.318-.552.642-1.041 1.689-.912 2.697.977.074 1.969-.491 2.578-1.219z" />
  </svg>
);

const OutlookMark: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
    <rect x="4" y="4" width="16" height="16" rx="2" fill="#0F6CBD" />
    <circle cx="12" cy="12" r="4.1" fill="none" stroke="#FFFFFF" strokeWidth="2" />
  </svg>
);

export const ExportCalendarFooter: React.FC<ExportCalendarFooterProps> = ({
  events,
  profile,
  requestDate,
}) => {
  const [isMobile, setIsMobile] = useState(false);
  const [activeProvider, setActiveProvider] = useState<CalendarProvider | null>(null);
  const [outlookAccount, setOutlookAccount] = useState<OutlookAccountType>('office');
  const [showGoogleIndividual, setShowGoogleIndividual] = useState(false);
  const [showOutlookIndividual, setShowOutlookIndividual] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [addedByProvider, setAddedByProvider] = useState<{
    google: Record<string, boolean>;
    outlook: Record<string, boolean>;
  }>({ google: {}, outlook: {} });

  useEffect(() => {
    const mobile = isMobileDevice();
    setIsMobile(mobile);
    if (mobile) {
      setShowGoogleIndividual(true);
      setShowOutlookIndividual(true);
    }
  }, []);

  useEffect(() => {
    setAddedByProvider({ google: {}, outlook: {} });
  }, [events]);

  const sortedEvents = useMemo(
    () =>
      [...events].sort((a, b) =>
        a.start.dateTime.localeCompare(b.start.dateTime)
      ),
    [events]
  );

  const isPrivatePreviewHost = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const host = window.location.hostname;
    return /^(localhost|127\.0\.0\.1)$/i.test(host) || /\.run\.app$/i.test(host);
  }, []);

  const httpsIcsUrl = useMemo(() => {
    if (typeof window === 'undefined' || !profile) return '#';
    const path = buildCalendarFeedPath(profile, requestDate || new Date());
    return `${window.location.origin}${path}`;
  }, [profile, requestDate]);

  const appleCalendarUrl = useMemo(() => {
    if (typeof window === 'undefined' || !profile) return '#';
    if (window.location.protocol === 'https:' && !isPrivatePreviewHost) {
      return buildCalendarFeedUrl(
        profile,
        requestDate || new Date(),
        window.location.host,
        'webcal'
      );
    }
    return buildCalendarFeedPath(profile, requestDate || new Date());
  }, [profile, requestDate, isPrivatePreviewHost]);

  const googleSubscribeUrl = useMemo(() => {
    if (httpsIcsUrl === '#') return '#';
    return generateGoogleCalendarSubscribeLink(httpsIcsUrl);
  }, [httpsIcsUrl]);

  const outlookSubscribeUrl = useMemo(() => {
    if (httpsIcsUrl === '#') return '#';
    return generateOutlookSubscribeLink(httpsIcsUrl, outlookAccount);
  }, [httpsIcsUrl, outlookAccount]);

  const handleDownloadIcs = () => {
    const icsContent = generateIcsContent(events);
    downloadStringAsFile(icsContent, 'plan_preventivo_unitec.ics', 'text/calendar');
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 3000);
  };

  const handleCopyFeedUrl = async () => {
    if (httpsIcsUrl === '#') return;
    await copyToClipboardSafe(httpsIcsUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2500);
  };

  const toggleProvider = (provider: CalendarProvider) => {
    setActiveProvider((prev) => (prev === provider ? null : provider));
  };

  const markEventAdded = (provider: 'google' | 'outlook', key: string) => {
    setAddedByProvider((prev) => ({
      ...prev,
      [provider]: {
        ...prev[provider],
        [key]: true,
      },
    }));
  };

  const renderIndividualChecklist = (provider: 'google' | 'outlook') => {
    const providerAdded = addedByProvider[provider];
    const addedCount = Object.values(providerAdded).filter(Boolean).length;
    const providerLabel =
      provider === 'google'
        ? 'Google Calendar'
        : outlookAccount === 'office'
        ? 'Outlook (trabajo / escuela)'
        : 'Outlook personal';

    return (
      <div className="space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-xs text-[#4B5563]">
            Toca «Agendar» en cada estudio para abrirlo en {providerLabel} con fecha e indicaciones listas; solo confirma Guardar.
          </p>
          {addedCount > 0 && (
            <span className="text-xs font-semibold text-[#047857] tabular-nums shrink-0">
              {addedCount === 1 ? '1 agendado' : `${addedCount} agendados`}
            </span>
          )}
        </div>

        <ul className="border border-[#D0D7DE] rounded-md divide-y divide-[#E5E7EB] bg-white">
          {sortedEvents.map((ev, idx) => {
            const yearStr = ev.start.dateTime.slice(0, 4);
            const monthIdx = parseInt(ev.start.dateTime.slice(5, 7), 10) - 1;
            const dayNum = parseInt(ev.start.dateTime.slice(8, 10), 10);
            const itemKey = ev.id || String(idx);
            const isAdded = Boolean(providerAdded[itemKey]);
            const eventHref =
              provider === 'google'
                ? generateGoogleCalendarWebLink(ev)
                : generateOutlookEventWebLink(ev, outlookAccount);

            return (
              <li
                key={itemKey}
                className={`flex items-center justify-between gap-2.5 sm:gap-3 px-3 sm:px-4 py-3 ${
                  isAdded ? 'bg-[#F0FDF4]' : 'bg-white'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs text-[#57606A] font-medium tabular-nums">
                    {dayNum} {MONTH_SHORT[monthIdx] || ''} {yearStr}
                  </div>
                  <div className="text-sm font-semibold text-[#111827] leading-snug mt-0.5">
                    {ev.summary}
                  </div>
                </div>
                <a
                  href={eventHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => markEventAdded(provider, itemKey)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 min-h-[40px] rounded-md text-xs font-semibold whitespace-nowrap hover:-translate-y-0.5 hover:shadow-xs active:translate-y-0 active:scale-[0.97] transition-all duration-150 ${
                    isAdded
                      ? 'bg-[#047857] text-white'
                      : 'bg-[#005596] hover:bg-[#006FBA] text-white'
                  }`}
                >
                  {isAdded ? (
                    <>
                      <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Listo</span>
                    </>
                  ) : (
                    <>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Agendar</span>
                    </>
                  )}
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    );
  };

  return (
    <div className="bg-white border border-[#D0D7DE] rounded-md p-6 sm:p-8 space-y-5">
      <div>
        <h2
          id="export-calendar-heading"
          className="text-lg font-bold text-[#003865] tracking-tight"
        >
          Guardar plan en tu calendario
        </h2>
        <p className="text-sm text-[#4B5563] mt-1 leading-relaxed">
          Elige tu calendario para agregar tus citas con recordatorios y preparación previa.
        </p>
      </div>

      {/* 3 Primary Calendar Provider Buttons (Desktop & Mobile) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => toggleProvider('google')}
          aria-expanded={activeProvider === 'google'}
          className={`flex items-center justify-between gap-3 px-4 py-3.5 min-h-[60px] rounded-md border text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm active:translate-y-0 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003865] ${
            activeProvider === 'google'
              ? 'bg-[#F0F6FC] border-[#005596] ring-1 ring-[#005596]'
              : 'bg-white border-[#C5CCD4] hover:border-[#005596]'
          }`}
        >
          <span className="flex items-center gap-3 min-w-0">
            <GoogleCalendarMark />
            <span className="min-w-0">
              <span className="block text-sm font-bold text-[#003865] leading-tight">
                Google Calendar
              </span>
              <span className="block text-xs text-[#4B5563] mt-0.5">
                {isMobile ? 'Agendar en 1 toque' : 'Agregar todo o uno por uno'}
              </span>
            </span>
          </span>
          {activeProvider === 'google' ? (
            <ChevronUp className="w-4 h-4 text-[#005596] shrink-0" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#6B7280] shrink-0" aria-hidden="true" />
          )}
        </button>

        <a
          href={appleCalendarUrl}
          target="_top"
          rel="noopener noreferrer"
          onClick={(e) => {
            if (isPrivatePreviewHost) {
              e.preventDefault();
            }
            setActiveProvider('apple');
          }}
          className={`flex items-center justify-between gap-3 px-4 py-3.5 min-h-[60px] rounded-md border text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm active:translate-y-0 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003865] ${
            activeProvider === 'apple'
              ? 'bg-[#F0F6FC] border-[#005596] ring-1 ring-[#005596]'
              : 'bg-white border-[#C5CCD4] hover:border-[#005596]'
          }`}
        >
          <span className="flex items-center gap-3 min-w-0">
            <AppleMark />
            <span className="min-w-0">
              <span className="block text-sm font-bold text-[#003865] leading-tight">
                Apple Calendar
              </span>
              <span className="block text-xs text-[#4B5563] mt-0.5">
                iPhone, iPad y Mac
              </span>
            </span>
          </span>
          <ExternalLink className="w-4 h-4 text-[#6B7280] shrink-0" aria-hidden="true" />
        </a>

        <button
          type="button"
          onClick={() => toggleProvider('outlook')}
          aria-expanded={activeProvider === 'outlook'}
          className={`flex items-center justify-between gap-3 px-4 py-3.5 min-h-[60px] rounded-md border text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm active:translate-y-0 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003865] ${
            activeProvider === 'outlook'
              ? 'bg-[#F0F6FC] border-[#005596] ring-1 ring-[#005596]'
              : 'bg-white border-[#C5CCD4] hover:border-[#005596]'
          }`}
        >
          <span className="flex items-center gap-3 min-w-0">
            <OutlookMark />
            <span className="min-w-0">
              <span className="block text-sm font-bold text-[#003865] leading-tight">
                Outlook
              </span>
              <span className="block text-xs text-[#4B5563] mt-0.5">
                Trabajo, escuela o personal
              </span>
            </span>
          </span>
          {activeProvider === 'outlook' ? (
            <ChevronUp className="w-4 h-4 text-[#005596] shrink-0" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#6B7280] shrink-0" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Expanded Panel: Google Calendar */}
      {activeProvider === 'google' && (
        <div className="bg-[#F6F8FA] border border-[#D0D7DE] rounded-md p-5 space-y-4">
          {!isMobile ? (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-[#003865]">
                    Agregar a Google Calendar
                  </h3>
                  <p className="text-xs text-[#4B5563] mt-0.5">
                    Se abrirá Google Calendar en tu navegador para confirmar la suscripción con todas las fechas del año.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <a
                    href={googleSubscribeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-md bg-[#E67700] hover:bg-[#F28411] text-white text-sm font-bold whitespace-nowrap shadow-sm hover:shadow-[0_6px_16px_rgba(230,119,0,0.32)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] transition-all duration-150"
                  >
                    <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Agregar todo a Google Calendar</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyFeedUrl}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-md bg-white hover:bg-[#F0F6FC] border border-[#9CA3AF] hover:border-[#005596] text-[#003865] text-xs font-semibold whitespace-nowrap active:scale-[0.97] transition-all duration-150 cursor-pointer"
                  >
                    {copiedUrl ? (
                      <Check className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{copiedUrl ? 'Enlace copiado' : 'Copiar enlace'}</span>
                  </button>
                </div>
              </div>

              {!isPrivatePreviewHost && (
                <p className="text-xs text-[#4B5563] leading-relaxed">
                  Si Google no muestra la confirmación, toca <em>Copiar enlace</em> y pégalo en{' '}
                  <a
                    href="https://calendar.google.com/calendar/r/settings/addbyurl"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#005596] hover:text-[#003865] underline underline-offset-2"
                  >
                    Agregar calendario → De URL
                  </a>
                  , o agenda estudio por estudio abajo.
                </p>
              )}

              {isPrivatePreviewHost && (
                <p className="text-xs text-[#B45309] font-medium">
                  En la vista previa privada Google Calendar no puede leer el enlace automático; funcionará en tu sitio publicado. Aquí puedes agendar uno por uno o descargar el archivo .ICS.
                </p>
              )}

              <div className="pt-3 border-t border-[#D8DEE4]">
                <button
                  type="button"
                  onClick={() => setShowGoogleIndividual((prev) => !prev)}
                  aria-expanded={showGoogleIndividual}
                  className="text-xs font-semibold text-[#005596] hover:text-[#003865] underline underline-offset-2 inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>
                    {showGoogleIndividual
                      ? 'Ocultar lista individual'
                      : '¿Prefieres elegir estudio por estudio?'}
                  </span>
                  {showGoogleIndividual ? (
                    <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>

              {showGoogleIndividual && renderIndividualChecklist('google')}
            </>
          ) : (
            <>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-[#003865]">
                  Google Calendar en celular
                </h3>
                <p className="text-xs text-[#4B5563]">
                  La app móvil de Google solo permite guardar citas una por una.
                </p>
              </div>
              {renderIndividualChecklist('google')}
            </>
          )}
        </div>
      )}

      {/* Expanded Panel: Apple Calendar */}
      {activeProvider === 'apple' && (
        <div className="bg-[#F6F8FA] border border-[#D0D7DE] rounded-md p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#003865]">
            Apple Calendar
          </h3>
          {isPrivatePreviewHost ? (
            <p className="text-xs text-[#B45309] font-medium leading-relaxed">
              Estás en una vista previa privada, por lo que Apple Calendar no puede suscribirse al enlace desde aquí. En tu sitio publicado se abrirá directo en la app de Calendario; mientras tanto puedes descargar el archivo .ICS.
            </p>
          ) : (
            <p className="text-xs text-[#374151] leading-relaxed">
              Si no se abrió automáticamente la app de Calendario para confirmar la suscripción, intenta con el enlace directo o descarga el archivo .ICS.
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {!isPrivatePreviewHost && (
              <a
                href={appleCalendarUrl}
                target="_top"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[40px] rounded-md bg-[#E67700] hover:bg-[#F28411] text-white text-xs font-bold shadow-sm hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] transition-all duration-150"
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Reintentar abrir en Apple Calendar</span>
              </a>
            )}
            <button
              type="button"
              onClick={handleDownloadIcs}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-md bg-white hover:bg-[#F0F6FC] border border-[#9CA3AF] hover:border-[#005596] text-[#003865] text-xs font-semibold active:scale-[0.97] transition-all duration-150 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{downloaded ? 'Archivo descargado' : 'Descargar archivo .ICS'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopyFeedUrl}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-md bg-white hover:bg-[#F0F6FC] border border-[#9CA3AF] hover:border-[#005596] text-[#003865] text-xs font-semibold active:scale-[0.97] transition-all duration-150 cursor-pointer"
            >
              {copiedUrl ? (
                <Check className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{copiedUrl ? 'Enlace copiado' : 'Copiar enlace'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Expanded Panel: Outlook (Office 365 & Personal) */}
      {activeProvider === 'outlook' && (
        <div className="bg-[#F6F8FA] border border-[#D0D7DE] rounded-md p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[#003865]">
                Agregar a Outlook
              </h3>
              <p className="text-xs text-[#4B5563] mt-0.5">
                Selecciona el tipo de cuenta para abrir el acceso correcto sin depender de archivos descargados.
              </p>
            </div>

            <div
              role="group"
              aria-label="Tipo de cuenta de Outlook"
              className="inline-grid grid-cols-2 rounded-md border border-[#9CA3AF] overflow-hidden divide-x divide-[#9CA3AF] bg-white shrink-0 self-start sm:self-auto"
            >
              <button
                type="button"
                onClick={() => setOutlookAccount('office')}
                aria-pressed={outlookAccount === 'office'}
                className={`px-3 py-2 min-h-[38px] text-xs font-semibold whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                  outlookAccount === 'office'
                    ? 'bg-[#005596] text-white'
                    : 'bg-white text-[#1F2937] hover:bg-[#F0F6FC]'
                }`}
              >
                Trabajo / escuela
              </button>
              <button
                type="button"
                onClick={() => setOutlookAccount('live')}
                aria-pressed={outlookAccount === 'live'}
                className={`px-3 py-2 min-h-[38px] text-xs font-semibold whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                  outlookAccount === 'live'
                    ? 'bg-[#005596] text-white'
                    : 'bg-white text-[#1F2937] hover:bg-[#F0F6FC]'
                }`}
              >
                Personal
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={outlookSubscribeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-md bg-[#E67700] hover:bg-[#F28411] text-white text-sm font-bold whitespace-nowrap shadow-sm hover:shadow-[0_6px_16px_rgba(230,119,0,0.32)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] transition-all duration-150"
            >
              <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Abrir todo en Outlook Web</span>
            </a>

            <button
              type="button"
              onClick={handleCopyFeedUrl}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-md bg-white hover:bg-[#F0F6FC] border border-[#9CA3AF] hover:border-[#005596] text-[#003865] text-xs font-semibold whitespace-nowrap active:scale-[0.97] transition-all duration-150 cursor-pointer"
            >
              {copiedUrl ? (
                <Check className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{copiedUrl ? '¡Enlace copiado!' : 'Copiar enlace del calendario'}</span>
            </button>
          </div>

          <p className="text-xs text-[#4B5563] leading-relaxed">
            <strong className="font-semibold text-[#111827]">Si te pide iniciar sesión corporativa</strong> y al entrar no aparece la ventana para guardar, toca <em>Copiar enlace del calendario</em> y en Outlook ve a{' '}
            <strong className="font-semibold text-[#111827]">Agregar calendario → Suscribirse desde la web → Pegar</strong>.
          </p>

          {isPrivatePreviewHost && (
            <p className="text-xs text-[#B45309] font-medium">
              En la vista previa privada Outlook no puede suscribirse al enlace automático; funcionará en tu sitio publicado. Mientras tanto puedes agendar estudio por estudio abajo o descargar el archivo .ICS.
            </p>
          )}

          <div className="pt-3 border-t border-[#D8DEE4]">
            <button
              type="button"
              onClick={() => setShowOutlookIndividual((prev) => !prev)}
              aria-expanded={showOutlookIndividual}
              className="text-xs font-semibold text-[#005596] hover:text-[#003865] underline underline-offset-2 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>
                {showOutlookIndividual
                  ? 'Ocultar lista individual'
                  : 'O agendar estudio por estudio en Outlook'}
              </span>
              {showOutlookIndividual ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

          {showOutlookIndividual && renderIndividualChecklist('outlook')}
        </div>
      )}

      {/* Discreet universal fallback links */}
      <div className="pt-4 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-3 text-xs text-[#4B5563]">
        <button
          type="button"
          onClick={handleDownloadIcs}
          className="font-semibold text-[#005596] hover:text-[#003865] underline underline-offset-2 inline-flex items-center gap-1.5 cursor-pointer"
        >
          {downloaded ? (
            <Check className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
          ) : (
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>{downloaded ? '¡Archivo .ICS descargado!' : 'Descargar archivo .ICS'}</span>
        </button>

        <button
          type="button"
          onClick={handleCopyFeedUrl}
          className="font-semibold text-[#4B5563] hover:text-[#003865] underline underline-offset-2 inline-flex items-center gap-1.5 cursor-pointer"
        >
          {copiedUrl ? (
            <Check className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
          ) : (
            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>{copiedUrl ? 'Enlace copiado al portapapeles' : 'Copiar enlace del calendario'}</span>
        </button>
      </div>
    </div>
  );
};
