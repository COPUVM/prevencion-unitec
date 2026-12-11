/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { UserHealthProfile } from '../types/calendar.ts';
import { generatePreventivePlan } from './preventiveEngine.ts';
import { generateIcsContent } from './exportCalendar.ts';
import { getDefaultTimeZone } from './timezone.ts';

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(encoded: string): string {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((encoded.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeCalendarFeedToken(
  profile: UserHealthProfile,
  requestDate: Date = new Date()
): string {
  const g = profile.gender === 'female' ? 'f' : 'm';
  const sed = profile.isSedentary ? '1' : '0';
  const rf = [
    profile.riskFactors.smoking ? '1' : '0',
    profile.riskFactors.vaping ? '1' : '0',
    profile.riskFactors.alcohol ? '1' : '0',
    profile.riskFactors.ultraprocessed ? '1' : '0',
  ].join('');
  const ts = String(requestDate.getTime());
  const tzEncoded = toBase64Url(profile.timeZone || getDefaultTimeZone());

  return `${profile.age}-${g}-${sed}-${rf}-${ts}-${tzEncoded}`;
}

export function decodeCalendarFeedToken(token: string): {
  profile: UserHealthProfile;
  requestDate: Date;
} {
  const parts = token.trim().split('-');
  const rawAge = Number(parts[0]);
  const age = Number.isInteger(rawAge) ? Math.min(95, Math.max(18, rawAge)) : 30;
  const gender: 'female' | 'male' = parts[1] === 'm' ? 'male' : 'female';
  const isSedentary = parts[2] === '1';
  const rf = parts[3] || '0000';
  const riskFactors = {
    smoking: rf[0] === '1',
    vaping: rf[1] === '1',
    alcohol: rf[2] === '1',
    ultraprocessed: rf[3] === '1',
  };

  const rawTs = Number(parts[4]);
  const requestDate =
    Number.isFinite(rawTs) && rawTs > 0 ? new Date(rawTs) : new Date();

  let tz = 'America/Mexico_City';
  const rawTz = parts.slice(5).join('-');
  if (rawTz) {
    try {
      const decoded = fromBase64Url(rawTz);
      if (decoded) tz = decoded;
    } catch {
      tz = 'America/Mexico_City';
    }
  }

  return {
    profile: {
      age,
      gender,
      isSedentary,
      riskFactors,
      timeZone: tz,
    },
    requestDate,
  };
}

export function buildCalendarFeedPath(
  profile: UserHealthProfile,
  requestDate: Date = new Date()
): string {
  const token = encodeCalendarFeedToken(profile, requestDate);
  return `/api/cal/${token}/plan-preventivo-unitec.ics`;
}

export function buildCalendarFeedQuery(
  profile: UserHealthProfile,
  requestDate: Date = new Date()
): string {
  const rf = [
    profile.riskFactors.smoking ? '1' : '0',
    profile.riskFactors.vaping ? '1' : '0',
    profile.riskFactors.alcohol ? '1' : '0',
    profile.riskFactors.ultraprocessed ? '1' : '0',
  ].join('');

  const params = new URLSearchParams({
    age: String(profile.age),
    g: profile.gender === 'female' ? 'f' : 'm',
    sed: profile.isSedentary ? '1' : '0',
    rf,
    tz: profile.timeZone || getDefaultTimeZone(),
    ts: String(requestDate.getTime()),
  });

  return params.toString();
}

export function buildCalendarFeedUrl(
  profile: UserHealthProfile,
  requestDate: Date,
  host: string,
  scheme: 'webcal' | 'https' | 'http' = 'webcal'
): string {
  const path = buildCalendarFeedPath(profile, requestDate);
  return `${scheme}://${host}${path}`;
}

export function parseCalendarFeedQuery(searchParams: URLSearchParams): {
  profile: UserHealthProfile;
  requestDate: Date;
} {
  const token = searchParams.get('token');
  if (token) {
    return decodeCalendarFeedToken(token);
  }

  const rawAge = Number(searchParams.get('age'));
  const age = Number.isInteger(rawAge) ? Math.min(95, Math.max(18, rawAge)) : 30;

  const g = searchParams.get('g');
  const gender: 'female' | 'male' = g === 'm' ? 'male' : 'female';

  const isSedentary = searchParams.get('sed') === '1';

  const rf = searchParams.get('rf') || '0000';
  const riskFactors = {
    smoking: rf[0] === '1',
    vaping: rf[1] === '1',
    alcohol: rf[2] === '1',
    ultraprocessed: rf[3] === '1',
  };

  const tz = searchParams.get('tz') || 'America/Mexico_City';

  const rawTs = Number(searchParams.get('ts'));
  const requestDate =
    Number.isFinite(rawTs) && rawTs > 0 ? new Date(rawTs) : new Date();

  return {
    profile: {
      age,
      gender,
      isSedentary,
      riskFactors,
      timeZone: tz,
    },
    requestDate,
  };
}

export function generateIcsFromQuery(searchParams: URLSearchParams): string {
  const { profile, requestDate } = parseCalendarFeedQuery(searchParams);
  const events = generatePreventivePlan(profile, requestDate);
  return generateIcsContent(events, requestDate);
}

export function generateIcsFromRequestUrl(
  rawUrl: string,
  fallbackToken?: string | string[]
): string {
  const url = new URL(rawUrl || '/', 'https://localhost');
  const pathMatch = url.pathname.match(/\/api\/cal\/([A-Za-z0-9_-]+)\//);
  if (pathMatch && pathMatch[1]) {
    const { profile, requestDate } = decodeCalendarFeedToken(pathMatch[1]);
    const events = generatePreventivePlan(profile, requestDate);
    return generateIcsContent(events, requestDate);
  }
  const normalizedFallback = Array.isArray(fallbackToken)
    ? fallbackToken[0]
    : fallbackToken;
  if (normalizedFallback && !url.searchParams.has('token')) {
    const { profile, requestDate } = decodeCalendarFeedToken(normalizedFallback);
    const events = generatePreventivePlan(profile, requestDate);
    return generateIcsContent(events, requestDate);
  }
  return generateIcsFromQuery(url.searchParams);
}
