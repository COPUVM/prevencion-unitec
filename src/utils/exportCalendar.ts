/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { GoogleCalendarEvent } from '../types/calendar.ts';

/**
 * Appends institutional branding suffix to exported calendar event titles
 */
export function formatCalendarExportTitle(summary: string): string {
  const trimmed = summary.trim();
  if (trimmed.endsWith('- UNITEC Salud')) {
    return trimmed;
  }
  return `${trimmed} - UNITEC Salud`;
}

/**
 * Detects Apple mobile/tablet devices (iPhone, iPad, iPod)
 */
export function isAppleMobileDevice(
  userAgent: string = typeof navigator !== 'undefined' ? navigator.userAgent : '',
  maxTouchPoints: number = typeof navigator !== 'undefined' ? navigator.maxTouchPoints || 0 : 0
): boolean {
  if (/iPhone|iPad|iPod/i.test(userAgent)) {
    return true;
  }
  if (/Macintosh/i.test(userAgent) && maxTouchPoints > 1) {
    return true;
  }
  return false;
}

/**
 * Detects Android devices
 */
export function isAndroidDevice(
  userAgent: string = typeof navigator !== 'undefined' ? navigator.userAgent : ''
): boolean {
  return /Android/i.test(userAgent);
}

/**
 * Detects mobile/tablet devices (iPhone, iPad, Android) while keeping Mac/Windows PCs on desktop flow
 */
export function isMobileDevice(
  userAgent: string = typeof navigator !== 'undefined' ? navigator.userAgent : '',
  maxTouchPoints: number = typeof navigator !== 'undefined' ? navigator.maxTouchPoints || 0 : 0
): boolean {
  if (isAppleMobileDevice(userAgent, maxTouchPoints) || isAndroidDevice(userAgent)) {
    return true;
  }
  return /webOS|BlackBerry|IEMobile|Opera Mini/i.test(userAgent);
}

/**
 * Creates a direct Google Calendar web create URL for an individual event
 */
export function generateGoogleCalendarWebLink(event: GoogleCalendarEvent): string {
  const toUtcCompact = (isoStr: string) => {
    try {
      const d = new Date(isoStr);
      return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    } catch {
      return isoStr.replace(/[-:]/g, '');
    }
  };

  const startUtc = toUtcCompact(event.start.dateTime);
  const endUtc = toUtcCompact(event.end.dateTime);

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: formatCalendarExportTitle(event.summary),
    details: `${event.description}\n\n[Plan Preventivo Anual - UNITEC Salud]`,
    dates: `${startUtc}/${endUtc}`,
    ctz: event.start.timeZone || 'UTC',
  });

  if (event.recurrence && event.recurrence[0]) {
    params.set('recur', event.recurrence[0]);
  }

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export type OutlookAccountType = 'office' | 'live';

/**
 * Creates a Google Calendar web subscription URL pointing to the public HTTPS .ics feed (best on desktop)
 */
export function generateGoogleCalendarSubscribeLink(httpsFeedUrl: string): string {
  const webcalUrl = httpsFeedUrl.replace(/^https?:\/\//i, 'webcal://');
  return `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcalUrl)}`;
}

/**
 * Creates an Outlook on the web subscription URL for Microsoft 365 (office) or personal (live) accounts
 */
export function generateOutlookSubscribeLink(
  httpsFeedUrl: string,
  accountType: OutlookAccountType = 'office',
  calendarName: string = 'Plan Preventivo Anual - UNITEC Salud'
): string {
  const host = accountType === 'live' ? 'outlook.live.com' : 'outlook.office.com';
  const params = new URLSearchParams({
    url: httpsFeedUrl,
    name: calendarName,
  });
  return `https://${host}/calendar/0/addfromweb?${params.toString()}`;
}

/**
 * Creates a direct Outlook web/app compose deeplink for an individual preventive study event
 */
export function generateOutlookEventWebLink(
  event: GoogleCalendarEvent,
  accountType: OutlookAccountType = 'office'
): string {
  const toUtcIso = (isoStr: string) => {
    try {
      return new Date(isoStr).toISOString().replace(/\.\d{3}Z$/, 'Z');
    } catch {
      return isoStr;
    }
  };

  const host = accountType === 'live' ? 'outlook.live.com' : 'outlook.office.com';
  const params = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: formatCalendarExportTitle(event.summary),
    startdt: toUtcIso(event.start.dateTime),
    enddt: toUtcIso(event.end.dateTime),
    body: `${event.description}\n\n[Plan Preventivo Anual - UNITEC Salud]`,
  });

  return `https://${host}/calendar/deeplink/compose?${params.toString()}`;
}

/**
 * Folds an iCalendar property line to <= 75 UTF-8 octets per RFC 5545 Section 3.1
 */
export function foldIcsLine(line: string): string {
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) {
    return line;
  }

  const tokens: string[] = [];
  const chars = Array.from(line);
  for (let i = 0; i < chars.length; i += 1) {
    if (chars[i] === '\\' && i + 1 < chars.length) {
      tokens.push(chars[i] + chars[i + 1]);
      i += 1;
    } else {
      tokens.push(chars[i]);
    }
  }

  const chunks: string[] = [];
  let current = '';
  let currentBytes = 0;
  const maxBytesFirst = 75;
  const maxBytesContinuation = 74; // accounting for leading single space

  for (const token of tokens) {
    const tokenBytes = encoder.encode(token).length;
    const limit = chunks.length === 0 ? maxBytesFirst : maxBytesContinuation;
    if (currentBytes + tokenBytes > limit && current.length > 0) {
      chunks.push(current);
      current = token;
      currentBytes = tokenBytes;
    } else {
      current += token;
      currentBytes += tokenBytes;
    }
  }
  if (current.length > 0) {
    chunks.push(current);
  }

  return chunks.join('\r\n ');
}

/**
 * Converts events into a valid iCalendar (.ics) RFC-5545 string
 */
export function generateIcsContent(events: GoogleCalendarEvent[], createdAt?: Date): string {
  const pad = (n: number) => n.toString().padStart(2, '0');
  const escapeIcsText = (str: string) =>
    str
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\r?\n/g, '\\n');
  const formatIcsDate = (isoStr: string) => {
    const d = new Date(isoStr);
    return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
  };

  const primaryTz = events[0]?.start?.timeZone || 'America/Mexico_City';

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Prevencion UNITEC//Plan Preventivo Anual//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Plan Preventivo Anual - UNITEC Salud',
    `X-WR-TIMEZONE:${escapeIcsText(primaryTz)}`,
  ];

  const dtStamp = createdAt
    ? formatIcsDate(createdAt.toISOString())
    : events[0]?.start?.dateTime
    ? formatIcsDate(events[0].start.dateTime)
    : formatIcsDate(new Date().toISOString());

  events.forEach((event, index) => {
    const dtStart = formatIcsDate(event.start.dateTime);
    const dtEnd = formatIcsDate(event.end.dateTime);
    const safeEventId = (event.id || `ev-${index}`).replace(/[^A-Za-z0-9_-]/g, '');
    const uid = `unitec-salud-${safeEventId}-${dtStart}@unitec.mx`;
    const exportedTitle = formatCalendarExportTitle(event.summary);

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${uid}`);
    lines.push(`DTSTAMP:${dtStamp}`);
    lines.push(`DTSTART:${dtStart}`);
    lines.push(`DTEND:${dtEnd}`);
    lines.push('STATUS:CONFIRMED');
    lines.push('TRANSP:OPAQUE');
    lines.push(foldIcsLine(`SUMMARY:${escapeIcsText(exportedTitle)}`));
    lines.push(foldIcsLine(`DESCRIPTION:${escapeIcsText(event.description)}`));

    if (event.recurrence) {
      event.recurrence.forEach((rrule) => {
        lines.push(foldIcsLine(rrule));
      });
    }

    // Reminders / VALARM
    if (event.reminders && event.reminders.overrides && event.reminders.overrides.length > 0) {
      const firstOverride = event.reminders.overrides[0];
      lines.push('BEGIN:VALARM');
      lines.push('ACTION:DISPLAY');
      lines.push(foldIcsLine(`DESCRIPTION:${escapeIcsText(exportedTitle)}`));
      lines.push(`TRIGGER:-PT${firstOverride.minutes}M`);
      lines.push('END:VALARM');
    }

    lines.push('END:VEVENT');
  });

  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

/**
 * On mobile (iPhone / Android), triggers the native OS share/app picker with the .ics file
 * so the user can choose their calendar app directly. On desktop (Mac / PC) or unsupported browsers,
 * falls back to downloading the .ics file as usual.
 */
export async function shareOrDownloadCalendarFile(
  events: GoogleCalendarEvent[],
  filename: string = 'plan_preventivo_unitec.ics'
): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const icsContent = generateIcsContent(events);

  if (
    isMobileDevice() &&
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof File !== 'undefined'
  ) {
    try {
      const file = new File([icsContent], filename, {
        type: 'text/calendar;charset=utf-8',
      });
      const canShareFiles =
        typeof navigator.canShare === 'function' ? navigator.canShare({ files: [file] }) : true;

      if (canShareFiles) {
        await navigator.share({
          files: [file],
          title: 'Plan Médico Preventivo - UNITEC Salud',
          text: 'Abre este archivo con tu aplicación de calendario para agendar tus estudios preventivos.',
        });
        return 'shared';
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'cancelled';
      }
      // If Web Share fails (e.g., restricted iframe or unsupported MIME), fall through to download
    }
  }

  downloadStringAsFile(icsContent, filename, 'text/calendar;charset=utf-8');
  return 'downloaded';
}

/**
 * Safely copies text to clipboard with legacy textarea fallback
 */
export async function copyToClipboardSafe(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Ignore and proceed to fallback
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.top = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const success = document.execCommand('copy');
    document.body.removeChild(textarea);
    return success;
  } catch {
    return false;
  }
}

/**
 * Downloads a string as a file in the browser
 */
export function downloadStringAsFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
