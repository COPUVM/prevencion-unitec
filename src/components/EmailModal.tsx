/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import type { GoogleCalendarEvent, UserHealthProfile } from '../types/calendar.ts';
import { getActiveRiskFactorKeys, RISK_FACTOR_LABELS } from '../utils/preventiveEngine.ts';
import { X, Send, Copy, Check, Download } from 'lucide-react';
import { copyToClipboardSafe, generateIcsContent, downloadStringAsFile } from '../utils/exportCalendar.ts';

interface EmailModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserHealthProfile;
  events: GoogleCalendarEvent[];
}

export const EmailModal: React.FC<EmailModalProps> = ({
  isOpen,
  onClose,
  profile,
  events,
}) => {
  const [recipientEmail, setRecipientEmail] = useState('');
  const [patientNote, setPatientNote] = useState('');
  const [copiedSummary, setCopiedSummary] = useState(false);

  if (!isOpen) return null;

  const activeFactors = getActiveRiskFactorKeys(profile).map((k) => RISK_FACTOR_LABELS[k]);
  const activityText = profile.isSedentary
    ? 'Menos de 2.5 horas a la semana (Sedentario)'
    : '2.5 horas o más a la semana (Moderado-Activo)';

  const emailSubject = encodeURIComponent(`Plan Médico Preventivo Anual - Prevención UNITEC`);
  const summaryBodyText = `PREVENCIÓN UNITEC - PLAN MÉDICO PREVENTIVO ANUAL
Edad: ${profile.age} años | Sexo: ${profile.gender === 'female' ? 'Femenino' : 'Masculino'}
Actividad física semanal: ${activityText}
Factores seleccionados: ${activeFactors.length > 0 ? activeFactors.join(', ') : 'Ninguno'}
Zona Horaria: ${profile.timeZone}
${patientNote ? `\nNota o comentario: ${patientNote}\n` : ''}
--- ESTUDIOS Y VALORACIONES RECOMENDADAS (${events.length}) ---
${events
  .map((e) => `• [${e.start.dateTime.slice(0, 10)}] ${e.summary}\n  ${e.description.replace(/\n+/g, ' ')}`)
  .join('\n\n')}

Generado mediante Prevención UNITEC (compatible con Google Calendar, Apple Calendar y Outlook)`;

  const mailtoLink = `mailto:${encodeURIComponent(recipientEmail)}?subject=${emailSubject}&body=${encodeURIComponent(summaryBodyText)}`;

  const handleCopyText = async () => {
    await copyToClipboardSafe(summaryBodyText);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2000);
  };

  const handleDownloadIcs = () => {
    const icsContent = generateIcsContent(events);
    downloadStringAsFile(icsContent, 'plan_preventivo_unitec.ics', 'text/calendar');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="email-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111827]/55"
    >
      <div className="bg-white border border-[#9CA3AF] rounded-md w-full max-w-2xl max-h-[90vh] flex flex-col shadow-lg overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#D8DEE4] flex items-start justify-between gap-4">
          <div>
            <h2 id="email-modal-title" className="text-base font-bold text-[#003865]">
              Enviar plan preventivo por correo
            </h2>
            <p className="text-xs text-[#4B5563] mt-0.5">
              Abre tu aplicación de correo con el resumen listo o copia el texto.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="p-1.5 rounded text-[#4B5563] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#003865]"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-4">
          <div>
            <label htmlFor="recipient-email" className="block text-sm font-semibold text-[#111827] mb-1.5">
              Correo electrónico destinatario
            </label>
            <input
              id="recipient-email"
              type="email"
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              placeholder="ejemplo@correo.com"
              className="w-full min-h-[40px] bg-white border border-[#9CA3AF] rounded px-3 py-2 text-sm text-[#111827] focus:outline-none focus:border-[#006FBA] focus-visible:outline-2 focus-visible:outline-[#006FBA]"
            />
          </div>

          <div>
            <label htmlFor="patient-note" className="block text-sm font-semibold text-[#111827] mb-1.5">
              Nota o comentario opcional
            </label>
            <textarea
              id="patient-note"
              rows={2}
              value={patientNote}
              onChange={(e) => setPatientNote(e.target.value)}
              placeholder="Ejemplo: Plan preventivo anual para revisión médica."
              className="w-full bg-white border border-[#9CA3AF] rounded px-3 py-2 text-sm text-[#111827] focus:outline-none focus:border-[#006FBA] focus-visible:outline-2 focus-visible:outline-[#006FBA] resize-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-sm font-semibold text-[#111827]">
                Vista previa del mensaje
              </span>
              <button
                type="button"
                onClick={handleCopyText}
                className="text-xs text-[#005596] hover:text-[#003865] font-semibold inline-flex items-center gap-1.5 underline underline-offset-2 cursor-pointer"
              >
                {copiedSummary ? (
                  <Check className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{copiedSummary ? 'Texto copiado' : 'Copiar texto'}</span>
              </button>
            </div>
            <div className="bg-[#F6F8FA] border border-[#D0D7DE] rounded p-4 text-xs text-[#1F2937] max-h-48 overflow-y-auto whitespace-pre-wrap leading-relaxed">
              {summaryBodyText}
            </div>
          </div>

          <div className="bg-[#F6F8FA] border border-[#D8DEE4] rounded px-4 py-3 text-xs text-[#374151] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span>
              💡 <strong className="font-semibold text-[#111827]">Opcional:</strong> descarga el archivo .ics si deseas adjuntarlo al correo.
            </span>
            <button
              type="button"
              onClick={handleDownloadIcs}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-md bg-white hover:bg-[#F0F6FC] hover:border-[#005596] text-[#003865] font-semibold border border-[#9CA3AF] shrink-0 whitespace-nowrap active:scale-[0.97] cursor-pointer transition-all duration-150"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Descargar .ICS</span>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#D8DEE4] bg-[#F6F8FA] flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 min-h-[40px] rounded-md border border-[#9CA3AF] bg-white hover:bg-[#EAEEF2] text-sm font-semibold text-[#1F2937] active:scale-[0.97] transition-all duration-150 cursor-pointer"
          >
            Cerrar
          </button>
          <a
            href={mailtoLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2 min-h-[40px] rounded-md bg-[#E67700] hover:bg-[#F28411] text-white text-sm font-bold whitespace-nowrap shadow-sm hover:shadow-[0_4px_12px_rgba(230,119,0,0.32)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003865]"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Abrir en correo</span>
          </a>
        </div>
      </div>
    </div>
  );
};
