import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generatePreventivePlan,
  generatePreventiveStudyPlan,
  DEFAULT_PROFILE,
  getActiveRiskFactorKeys,
  getRollingMonths,
  createEmptyProfileDraft,
  validateProfileDraft,
  PREVENTIVE_MATRIX,
} from './preventiveEngine.ts';
import {
  generateIcsContent,
  formatCalendarExportTitle,
  generateGoogleCalendarSubscribeLink,
  generateOutlookSubscribeLink,
  generateOutlookEventWebLink,
  isAppleMobileDevice,
  isAndroidDevice,
  isMobileDevice,
} from './exportCalendar.ts';
import {
  buildCalendarFeedUrl,
  decodeCalendarFeedToken,
  generateIcsFromQuery,
  generateIcsFromRequestUrl,
  parseCalendarFeedQuery,
} from './calendarFeed.ts';
import type { UserHealthProfile } from '../types/calendar.ts';

test('matrix contains all 14 preventive recommendations', () => {
  assert.equal(PREVENTIVE_MATRIX.length, 14);
});

test('generates studies with matrix descriptions, no R-XX code in summary, and no recurring habits', () => {
  const studies = generatePreventiveStudyPlan(DEFAULT_PROFILE);
  assert.ok(studies.length > 0, 'Should generate at least one study');

  for (const study of studies) {
    assert.ok(study.description.length > 10);
    assert.ok(study.preparation.length > 10);
    assert.equal(study.event.recurrence, undefined, 'Should not generate recurring habit events');
    assert.ok(!/\[R-\d+\]/.test(study.event.summary), 'Summary should not expose internal R-XX code');
    assert.ok(study.event.description.includes(study.description));
    assert.ok(study.event.description.includes(study.preparation));
  }
});

test('woman aged 32 with 0 risk factors gets Citología cervical (25-99), Vacunación, and Presión arterial', () => {
  const profile32: UserHealthProfile = {
    age: 32,
    gender: 'female',
    isSedentary: false,
    riskFactors: {
      smoking: false,
      vaping: false,
      alcohol: false,
      ultraprocessed: false,
    },
    timeZone: 'America/Mexico_City',
  };

  const ids = generatePreventiveStudyPlan(profile32).map((s) => s.matrixId);
  assert.ok(ids.includes('R-02'), 'Woman aged 32 (range 25-99) must receive Citología cervical even without smoking');
  assert.ok(ids.includes('R-12'), 'Woman aged 32 must receive Esquema de vacunación');
  assert.ok(ids.includes('R-13'), 'Woman aged 32 must receive Presión arterial');
  assert.ok(!ids.includes('R-01'), 'Woman aged 32 is below 35-99 range for Mastografía');
});

test('woman aged 35+ with 0 risk factors gets Mastografía bilateral (35-99) and Citología cervical (25-99)', () => {
  const profile36: UserHealthProfile = {
    age: 36,
    gender: 'female',
    isSedentary: false,
    riskFactors: {
      smoking: false,
      vaping: false,
      alcohol: false,
      ultraprocessed: false,
    },
    timeZone: 'America/Mexico_City',
  };

  const ids = generatePreventiveStudyPlan(profile36).map((s) => s.matrixId);
  assert.deepEqual(ids, ['R-01', 'R-02', 'R-04', 'R-12', 'R-13', 'R-14']);
});

test('male 50 with vaping gets R-06, R-07, R-09, R-12, R-13, R-14 and excludes R-15 (age > 45)', () => {
  const profile: UserHealthProfile = {
    age: 50,
    gender: 'male',
    isSedentary: false,
    riskFactors: {
      smoking: false,
      vaping: true,
      alcohol: false,
      ultraprocessed: false,
    },
    timeZone: 'America/Mexico_City',
  };

  const ids = generatePreventiveStudyPlan(profile).map((s) => s.matrixId);
  assert.deepEqual(ids, ['R-04', 'R-06', 'R-07', 'R-09', 'R-12', 'R-13', 'R-14']);
  assert.equal(getActiveRiskFactorKeys(profile).length, 1);
});

test('young male (25) with 0 risk factors gets R-12, R-13, R-15', () => {
  const profile: UserHealthProfile = {
    age: 25,
    gender: 'male',
    isSedentary: false,
    riskFactors: {
      smoking: false,
      vaping: false,
      alcohol: false,
      ultraprocessed: false,
    },
    timeZone: 'America/Mexico_City',
  };

  const ids = generatePreventiveStudyPlan(profile).map((s) => s.matrixId);
  assert.deepEqual(ids, ['R-12', 'R-13', 'R-15']);
});

test('distributes studies across 12 upcoming rolling months without saturating a single month', () => {
  const maxRiskFemale: UserHealthProfile = {
    age: 55,
    gender: 'female',
    isSedentary: true,
    riskFactors: {
      smoking: true,
      vaping: true,
      alcohol: true,
      ultraprocessed: true,
    },
    timeZone: 'America/Mexico_City',
  };

  const reqDate = new Date('2026-11-24T18:00:00Z');
  const events = generatePreventivePlan(maxRiskFemale, reqDate);
  assert.equal(events.length, 12);
  const uniqueMonths = new Set(events.map((e) => e.start.dateTime.slice(0, 7)));
  assert.equal(uniqueMonths.size, 12, 'All 12 studies should occupy 12 distinct YYYY-MM months');

  for (const ev of events) {
    assert.ok(
      new Date(ev.start.dateTime).getTime() > reqDate.getTime(),
      `Event ${ev.summary} (${ev.start.dateTime}) must be scheduled strictly after request date`
    );
  }
});

test('rolling months advance to next month when requested late in the month (>= 25)', () => {
  const lateDate = new Date('2027-02-27T18:00:00Z');
  const slots = getRollingMonths(lateDate, 'America/Mexico_City');
  assert.equal(slots.length, 12);
  assert.deepEqual(slots[0], { year: 2027, month: 3, baseDay: 12 });
  assert.deepEqual(slots[11], { year: 2028, month: 2, baseDay: 12 });

  const events = generatePreventivePlan(DEFAULT_PROFILE, lateDate);
  for (const ev of events) {
    assert.ok(
      new Date(ev.start.dateTime).getTime() > lateDate.getTime(),
      `Event ${ev.start.dateTime} must be in the future after 2027-02-27`
    );
  }
});

test('generateIcsContent escapes text, folds lines <= 75 octets, uses deterministic UIDs, and appends - UNITEC Salud', () => {
  const reqDate = new Date('2026-11-24T18:00:00Z');
  const events = generatePreventivePlan(DEFAULT_PROFILE, reqDate);
  const ics = generateIcsContent(events);
  const icsRepeat = generateIcsContent(events);
  assert.equal(ics, icsRepeat, 'ICS output should be deterministic across calls');
  assert.ok(ics.includes('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('END:VCALENDAR'));
  assert.ok(ics.includes('BEGIN:VEVENT'));
  assert.ok(ics.includes(`X-WR-TIMEZONE:${DEFAULT_PROFILE.timeZone}`));
  assert.ok(ics.includes('DTSTART:20270212T'), 'Feb study requested in Nov 2026 should land in Feb 2027');

  const encoder = new TextEncoder();
  const physicalLines = ics.split('\r\n');
  for (const line of physicalLines) {
    assert.ok(
      encoder.encode(line).length <= 75,
      `RFC 5545 line exceeds 75 octets: ${line}`
    );
  }

  const unfolded = ics.replace(/\r\n /g, '');
  assert.ok(unfolded.includes('Mastografía bilateral - UNITEC Salud'), 'Each exported study must include - UNITEC Salud');
  assert.equal(
    formatCalendarExportTitle('🩸 Glucosa en ayunas'),
    '🩸 Glucosa en ayunas - UNITEC Salud'
  );
  assert.equal(
    formatCalendarExportTitle('🩸 Glucosa en ayunas - UNITEC Salud'),
    '🩸 Glucosa en ayunas - UNITEC Salud'
  );
});

test('isMobileDevice detects iPhone, Android, and iPadOS while keeping Mac and PC desktop', () => {
  const iphoneUa = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15';
  const androidUa = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36';
  const macUa = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36';
  const winUa = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';

  assert.equal(isAppleMobileDevice(iphoneUa, 5), true);
  assert.equal(isAppleMobileDevice(macUa, 5), true);
  assert.equal(isAppleMobileDevice(macUa, 0), false);
  assert.equal(isAndroidDevice(androidUa), true);
  assert.equal(isAndroidDevice(iphoneUa), false);
  assert.equal(isMobileDevice(iphoneUa, 5), true);
  assert.equal(isMobileDevice(androidUa, 5), true);
  assert.equal(isMobileDevice(macUa, 0), false);
  assert.equal(isMobileDevice(winUa, 10), false);
});

test('calendarFeed encodes query-free .ics webcal URL and round-trips profile cleanly', () => {
  const reqDate = new Date('2026-11-25T15:00:00Z');
  const urlStr = buildCalendarFeedUrl(
    {
      age: 32,
      gender: 'female',
      isSedentary: true,
      riskFactors: {
        smoking: true,
        vaping: false,
        alcohol: false,
        ultraprocessed: false,
      },
      timeZone: 'America/Mexico_City',
    },
    reqDate,
    'prevencion-unitec.vercel.app',
    'webcal'
  );

  assert.ok(urlStr.startsWith('webcal://prevencion-unitec.vercel.app/api/cal/'));
  assert.ok(urlStr.endsWith('/plan-preventivo-unitec.ics'));
  assert.ok(!urlStr.includes('?'), 'webcal URL must have zero query parameters for strict Apple Calendar validation');

  const parsedUrl = new URL(urlStr.replace(/^webcal:/, 'https:'));
  const token = parsedUrl.pathname.split('/api/cal/')[1].split('/')[0];
  const { profile, requestDate } = decodeCalendarFeedToken(token);
  assert.equal(profile.age, 32);
  assert.equal(profile.gender, 'female');
  assert.equal(profile.isSedentary, true);
  assert.equal(profile.riskFactors.smoking, true);
  assert.equal(profile.riskFactors.vaping, false);
  assert.equal(profile.timeZone, 'America/Mexico_City');
  assert.equal(requestDate.getTime(), reqDate.getTime());

  const icsFromPath = generateIcsFromRequestUrl(parsedUrl.pathname).replace(/\r\n /g, '');
  assert.ok(icsFromPath.includes('BEGIN:VCALENDAR'));
  assert.ok(icsFromPath.includes('Citología cervical (Papanicolaou) - UNITEC Salud'));

  const icsFromFallbackToken = generateIcsFromRequestUrl('/api/calendar', token).replace(/\r\n /g, '');
  assert.ok(icsFromFallbackToken.includes('Citología cervical (Papanicolaou) - UNITEC Salud'));

  // Timezone whose base64url encoding contains a hyphen ('-')
  const tzWithHyphenUrl = buildCalendarFeedUrl(
    {
      age: 40,
      gender: 'male',
      isSedentary: false,
      riskFactors: { smoking: false, vaping: false, alcohol: false, ultraprocessed: false },
      timeZone: 'America/Argentina/Buenos_Aires',
    },
    reqDate,
    'prevencion-unitec.vercel.app',
    'https'
  );
  const hyphenToken = new URL(tzWithHyphenUrl).pathname.split('/api/cal/')[1].split('/')[0];
  assert.equal(decodeCalendarFeedToken(hyphenToken).profile.timeZone, 'America/Argentina/Buenos_Aires');

  // Legacy query string compatibility
  const legacyParams = new URLSearchParams({
    age: '32',
    g: 'f',
    sed: '1',
    rf: '1000',
    tz: 'America/Mexico_City',
    ts: String(reqDate.getTime()),
  });
  const legacy = parseCalendarFeedQuery(legacyParams);
  assert.equal(legacy.profile.age, 32);
  assert.ok(generateIcsFromQuery(legacyParams).includes('BEGIN:VCALENDAR'));
});

test('Google Calendar and Outlook subscription/event links encode feed URLs and - UNITEC Salud branding', () => {
  const feedUrl = 'https://prevencion-unitec.vercel.app/api/cal/32-f-1-1000-1795621929382-VVRD/plan-preventivo-unitec.ics';
  const expectedWebcal = 'webcal://prevencion-unitec.vercel.app/api/cal/32-f-1-1000-1795621929382-VVRD/plan-preventivo-unitec.ics';
  const googleSub = generateGoogleCalendarSubscribeLink(feedUrl);
  assert.ok(googleSub.startsWith('https://calendar.google.com/calendar/render?cid='));
  assert.ok(googleSub.includes(encodeURIComponent(expectedWebcal)));

  const officeSub = generateOutlookSubscribeLink(feedUrl, 'office');
  assert.ok(officeSub.startsWith('https://outlook.office.com/calendar/0/addfromweb?'));
  assert.equal(new URL(officeSub).searchParams.get('url'), feedUrl);

  const liveSub = generateOutlookSubscribeLink(feedUrl, 'live');
  assert.ok(liveSub.startsWith('https://outlook.live.com/calendar/0/addfromweb?'));
  assert.equal(new URL(liveSub).searchParams.get('url'), feedUrl);

  const events = generatePreventivePlan(DEFAULT_PROFILE, new Date('2026-11-25T15:00:00Z'));
  const officeEvent = new URL(generateOutlookEventWebLink(events[0], 'office'));
  assert.equal(officeEvent.hostname, 'outlook.office.com');
  assert.equal(officeEvent.pathname, '/calendar/deeplink/compose');
  assert.ok(officeEvent.searchParams.get('subject')?.endsWith('- UNITEC Salud'));
  assert.ok(officeEvent.searchParams.get('startdt')?.endsWith('Z'));

  const liveEvent = new URL(generateOutlookEventWebLink(events[0], 'live'));
  assert.equal(liveEvent.hostname, 'outlook.live.com');
});

test('createEmptyProfileDraft starts blank and validateProfileDraft enforces required fields', () => {
  const empty = createEmptyProfileDraft();
  assert.equal(empty.age, '');
  assert.equal(empty.gender, null);
  assert.equal(empty.isSedentary, null);
  assert.deepEqual(empty.riskFactors, {
    smoking: false,
    vaping: false,
    alcohol: false,
    ultraprocessed: false,
  });

  const invalidResult = validateProfileDraft(empty);
  assert.equal(invalidResult.profile, null);
  assert.ok(invalidResult.errors.age);
  assert.ok(invalidResult.errors.gender);
  assert.ok(invalidResult.errors.isSedentary);

  const outOfRangeResult = validateProfileDraft({
    ...empty,
    age: '15',
    gender: 'female',
    isSedentary: false,
  });
  assert.equal(outOfRangeResult.profile, null);
  assert.ok(outOfRangeResult.errors.age);

  const validResult = validateProfileDraft({
    ...empty,
    age: '32',
    gender: 'female',
    isSedentary: false,
  });
  assert.deepEqual(validResult.errors, {});
  assert.equal(validResult.profile?.age, 32);
  assert.equal(validResult.profile?.gender, 'female');
  assert.equal(validResult.profile?.isSedentary, false);
});

test('standalone api/calendar.js has zero imports, canonical default export, and matches calendarFeed byte-for-byte', async () => {
  const { readFileSync } = await import('node:fs');
  const rawSource = readFileSync(new URL('../../api/calendar.js', import.meta.url), 'utf8');
  assert.equal(/^import\s/m.test(rawSource), false);
  assert.ok(rawSource.includes('export default function handler(req, res)'));

  const mod = await import('../../api/calendar.js');
  const handler = mod.default;
  const invoke = (req: { method?: string; url?: string; query?: Record<string, string> }) => {
    const headers: Record<string, string> = {};
    let body = '';
    const res = {
      statusCode: 0,
      setHeader(name: string, value: string) {
        headers[name.toLowerCase()] = value;
      },
      end(chunk = '') {
        body += chunk;
      },
    };
    handler(req, res);
    return { statusCode: res.statusCode, headers, body };
  };

  const sampleTokens = [
    '62-f-1-0010-1797026321626-QW1lcmljYS9NZXhpY29fQ2l0eQ',
    '32-f-1-1000-1796990400000-QW1lcmljYS9NZXhpY29fQ2l0eQ',
    '50-m-0-0101-1796990400000-QW1lcmljYS9BcmdlbnRpbmEvQnVlbm9zX0FpcmVz',
  ];

  for (const token of sampleTokens) {
    const path = `/api/cal/${token}/plan-preventivo-unitec.ics`;
    const expected = generateIcsFromRequestUrl(path);
    const getRes = invoke({ method: 'GET', url: path });
    assert.equal(getRes.statusCode, 200);
    assert.equal(getRes.headers['content-type'], 'text/calendar; charset=utf-8');
    assert.equal(Number(getRes.headers['content-length']), Buffer.byteLength(expected, 'utf8'));
    assert.equal(getRes.body, expected);

    const rawLines = getRes.body.split('\r\n');
    for (let i = 0; i < rawLines.length - 1; i += 1) {
      assert.ok(Buffer.byteLength(rawLines[i], 'utf8') <= 75);
      assert.equal(
        rawLines[i].endsWith('\\') && rawLines[i + 1].startsWith(' '),
        false,
        `Must not fold immediately after backslash escape: ${rawLines[i]}`
      );
    }

    const rewriteRes = invoke({ method: 'GET', url: `/api/calendar?token=${token}` });
    assert.equal(rewriteRes.body, expected);

    const queryObjRes = invoke({ method: 'GET', url: '/api/calendar', query: { token } });
    assert.equal(queryObjRes.body, expected);

    const headRes = invoke({ method: 'HEAD', url: path });
    assert.equal(headRes.statusCode, 200);
    assert.equal(headRes.body, '');
  }
});
