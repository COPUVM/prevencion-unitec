/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Self-contained Vercel Serverless Function serving RFC 5545 .ics feeds.
 * Kept as a committed zero-import ESM file so Vercel detects /api/calendar
 * before running `vite build` and executes it directly on Node.js with zero
 * module-resolution dependencies. Parity with src/utils/calendarFeed.ts is
 * verified in src/utils/preventiveEngine.test.ts.
 */

function getDefaultTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Mexico_City';
  } catch {
    return 'America/Mexico_City';
  }
}

function getTimeZoneOffsetString(date, timeZone) {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'longOffset',
    });
    const parts = formatter.formatToParts(date);
    const tzPart = parts.find((p) => p.type === 'timeZoneName');
    if (tzPart && tzPart.value.startsWith('GMT')) {
      const rawOffset = tzPart.value.replace('GMT', '');
      if (!rawOffset) return '+00:00';
      if (rawOffset.includes(':')) {
        const sign = rawOffset[0];
        const [h, m] = rawOffset.slice(1).split(':');
        return `${sign}${h.padStart(2, '0')}:${m.padStart(2, '0')}`;
      }
      const sign = rawOffset[0];
      const h = rawOffset.slice(1);
      return `${sign}${h.padStart(2, '0')}:00`;
    }
  } catch {
    // Fallback to host offset
  }
  const offsetMinutes = -date.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const absMinutes = Math.abs(offsetMinutes);
  const hours = Math.floor(absMinutes / 60).toString().padStart(2, '0');
  const minutes = (absMinutes % 60).toString().padStart(2, '0');
  return `${sign}${hours}:${minutes}`;
}

function formatToIsoWithOffset(year, month, day, hours, minutes, timeZone) {
  const paddedMonth = month.toString().padStart(2, '0');
  const paddedDay = day.toString().padStart(2, '0');
  const paddedHours = hours.toString().padStart(2, '0');
  const paddedMinutes = minutes.toString().padStart(2, '0');
  const sampleDate = new Date(Date.UTC(year, month - 1, day, hours, minutes));
  const offsetStr = getTimeZoneOffsetString(sampleDate, timeZone);
  return `${year}-${paddedMonth}-${paddedDay}T${paddedHours}:${paddedMinutes}:00${offsetStr}`;
}

const PREVENTIVE_MATRIX = [
  {
    id: 'R-01',
    title: 'Mastografía bilateral',
    emoji: '🎗️',
    sex: 'Femenino',
    minAge: 35,
    maxAge: 99,
    factors: ['alcohol', 'smoking', 'sedentary', 'ultraprocessed'],
    routineByAgeSex: true,
    description:
      'Estudio de imagen que utiliza rayos X en dosis bajas para examinar el tejido mamario y detectar cambios o lesiones',
    preparation:
      'Agendar cita previa (requiere orden médica). Acudir recién bañada sin aplicar desodorante, talco, crema o perfume en axilas y pecho. Llevar estudios previos comparativos y comunicar si existe sospecha de embarazo.',
    preferredMonth: 10,
    preferredHour: 9,
    preferredMin: 0,
    durationMin: 45,
    colorId: '11',
  },
  {
    id: 'R-02',
    title: 'Citología cervical (Papanicolaou)',
    emoji: '🌸',
    sex: 'Femenino',
    minAge: 25,
    maxAge: 99,
    factors: ['smoking'],
    routineByAgeSex: true,
    description:
      'Estudio de tamizaje que consiste en recolectar células del cuello uterino para identificar alteraciones celulares que podrían evolucionar',
    preparation:
      'Agendar cita previa (requiere valoración médica). Acudir sin estar menstruando, mantener abstinencia sexual 48 horas antes y evitar el uso de óvulos, cremas o duchas vaginales durante las 48 horas previas.',
    preferredMonth: 6,
    preferredHour: 10,
    preferredMin: 30,
    durationMin: 45,
    colorId: '11',
  },
  {
    id: 'R-03',
    title: 'Densitometría ósea',
    emoji: '🦴',
    sex: 'Femenino',
    minAge: 50,
    maxAge: 99,
    factors: ['smoking', 'sedentary', 'alcohol', 'ultraprocessed'],
    routineByAgeSex: true,
    description:
      'Estudio de imagen que utiliza una dosis baja de rayos X para medir la densidad mineral de los huesos y evaluar su resistencia',
    preparation:
      'Agendar cita previa y presentar orden médica. Suspender suplementos de calcio 24 horas antes. Acudir con ropa cómoda sin cierres ni botones metálicos, llevar estudios previos y avisar si existe embarazo.',
    preferredMonth: 12,
    preferredHour: 10,
    preferredMin: 0,
    durationMin: 40,
    colorId: '11',
  },
  {
    id: 'R-04',
    title: 'Glucosa en ayunas',
    emoji: '🩸',
    sex: 'Ambos',
    minAge: 35,
    maxAge: 99,
    factors: ['sedentary', 'ultraprocessed'],
    routineByAgeSex: true,
    description:
      'Análisis de sangre que mide la concentración de glucosa después de un periodo de al menos 8 horas sin consumir alimentos ni bebidas calóricas.',
    preparation:
      'Agendar cita previa con orden médica. Guardar ayuno estricto de 8 a 12 horas (solo se permite tomar agua simple). Evitar fumar, mascar chicle o realizar ejercicio intenso la mañana del estudio.',
    preferredMonth: 2,
    preferredHour: 8,
    preferredMin: 0,
    durationMin: 30,
    colorId: '11',
  },
  {
    id: 'R-05',
    title: 'Evaluación antropométrica',
    emoji: '📏',
    sex: 'Ambos',
    minAge: 18,
    maxAge: 99,
    factors: ['sedentary', 'ultraprocessed'],
    description:
      'Medición clínica de peso, estatura, índice de masa corporal (IMC) y circunferencia de cintura para evaluar la composición corporal y el riesgo cardiometabólico.',
    preparation:
      'Acudir con ropa ligera, sin calzado y retirar objetos pesados o metálicos (llaves, cinturón, reloj). Se recomienda realizarla en horario matutino y tras haber evacuado vejiga.',
    preferredMonth: 1,
    preferredHour: 9,
    preferredMin: 0,
    durationMin: 30,
    colorId: '5',
  },
  {
    id: 'R-06',
    title: 'Tamizaje prostático',
    emoji: '🛡️',
    sex: 'Masculino',
    minAge: 45,
    maxAge: 99,
    factors: ['age'],
    description:
      'Análisis de sangre que cuantifica una proteína producida por la glándula prostática para detectar oportunamente inflamación, crecimiento benigno o alteraciones celulares.',
    preparation:
      'Agendar cita previa con orden médica. Evitar eyaculación, relaciones sexuales, ciclismo o ejercicio intenso durante las 48 horas previas, ya que pueden elevar temporalmente los niveles. Llevar resultados anteriores.',
    preferredMonth: 12,
    preferredHour: 8,
    preferredMin: 30,
    durationMin: 30,
    colorId: '11',
  },
  {
    id: 'R-07',
    title: 'Tamizaje de consumo de sustancias (AUDIT / Fagerström)',
    emoji: '📋',
    sex: 'Ambos',
    minAge: 18,
    maxAge: 99,
    factors: ['smoking', 'vaping', 'alcohol'],
    description:
      'Evaluación clínica mediante cuestionarios estandarizados para medir el grado de dependencia al alcohol, tabaco o vapeadores e identificar riesgos respiratorios, cardiovasculares y metabólicos.',
    preparation:
      'Responder con honestidad los instrumentos de tamizaje (AUDIT para alcohol, Fagerström para nicotina o ASSIST). No requiere ayuno ni preparación física previa; sirve para definir si se requieren estudios complementarios.',
    preferredMonth: 9,
    preferredHour: 11,
    preferredMin: 0,
    durationMin: 30,
    colorId: '5',
  },
  {
    id: 'R-08',
    title: 'Pruebas de función hepática (PFH)',
    emoji: '🧪',
    sex: 'Ambos',
    minAge: 18,
    maxAge: 99,
    factors: ['alcohol', 'ultraprocessed'],
    description:
      'Perfil sanguíneo que mide enzimas (TGO, TGP, GGT) y bilirrubinas para evaluar la salud del hígado y detectar inflamación, hígado graso o daño hepático temprano.',
    preparation:
      'Agendar cita previa con orden médica. Guardar ayuno de 8 a 12 horas (solo agua simple) y evitar el consumo de bebidas alcohólicas durante al menos 72 horas previas a la toma de muestra.',
    preferredMonth: 7,
    preferredHour: 8,
    preferredMin: 0,
    durationMin: 30,
    colorId: '11',
  },
  {
    id: 'R-09',
    title: 'Espirometría simple',
    emoji: '🫁',
    sex: 'Ambos',
    minAge: 18,
    maxAge: 99,
    factors: ['smoking', 'vaping'],
    description:
      'Prueba funcional respiratoria que mide el volumen y la velocidad del aire que inhalas y exhalas, detectando obstrucción bronquial o disminución de la capacidad pulmonar.',
    preparation:
      'Agendar cita previa con orden médica. No fumar ni vapear al menos 24 horas antes. Evitar comidas abundantes, cafeína o ejercicio vigoroso 4 horas antes y acudir con ropa holgada.',
    preferredMonth: 8,
    preferredHour: 10,
    preferredMin: 0,
    durationMin: 45,
    colorId: '11',
  },
  {
    id: 'R-11',
    title: 'Revisión dental integral',
    emoji: '🦷',
    sex: 'Ambos',
    minAge: 18,
    maxAge: 99,
    factors: ['smoking', 'ultraprocessed'],
    description:
      'Evaluación odontológica para revisar dientes, encías y mucosa oral, realizar limpieza profesional y prevenir caries, gingivitis, enfermedad periodontal o lesiones bucales.',
    preparation:
      'Realizar cepillado dental habitual antes de acudir a la consulta. Comunicar al odontólogo si existe embarazo, alergias a medicamentos o si se toman anticoagulantes.',
    preferredMonth: 4,
    preferredHour: 11,
    preferredMin: 0,
    durationMin: 45,
    colorId: '5',
  },
  {
    id: 'R-12',
    title: 'Esquema de vacunación',
    emoji: '💉',
    sex: 'Ambos',
    minAge: 18,
    maxAge: 99,
    factors: ['none'],
    description:
      'Revisión de cartilla y aplicación de biológicos de refuerzo (como Influenza, Tétanos-Difteria, Hepatitis B o VPH) para mantener activa la inmunidad contra enfermedades infecciosas.',
    preparation:
      'Presentar Cartilla Nacional de Salud o comprobantes previos. Acudir sin fiebre ni infecciones agudas en curso y comunicar al personal de enfermería si existe embarazo o alergias graves.',
    preferredMonth: 11,
    preferredHour: 10,
    preferredMin: 30,
    durationMin: 30,
    colorId: '11',
  },
  {
    id: 'R-13',
    title: 'Presión arterial',
    emoji: '🩺',
    sex: 'Ambos',
    minAge: 18,
    maxAge: 99,
    factors: ['sedentary', 'smoking', 'vaping', 'ultraprocessed'],
    routineByAgeSex: true,
    description:
      'Medición no invasiva de la fuerza que ejerce la sangre contra las paredes arteriales durante el latido y el reposo cardiaco, fundamental para detectar hipertensión silenciosa.',
    preparation:
      'Permanecer sentado y en reposo absoluto durante 5 a 10 minutos antes de la medición, con la espalda apoyada y los pies en el suelo. Evitar cafeína, fumar, vapear o hacer ejercicio 30 minutos antes.',
    preferredMonth: 5,
    preferredHour: 9,
    preferredMin: 30,
    durationMin: 25,
    colorId: '11',
  },
  {
    id: 'R-14',
    title: 'Perfil de lípidos',
    emoji: '🫀',
    sex: 'Ambos',
    minAge: 35,
    maxAge: 99,
    factors: ['sedentary', 'smoking', 'ultraprocessed'],
    routineByAgeSex: true,
    description:
      'Análisis de sangre que cuantifica colesterol total, colesterol HDL (protector), colesterol LDL y triglicéridos para calcular el riesgo de enfermedad cardiovascular y aterosclerosis.',
    preparation:
      'Agendar cita previa con orden médica. Ayuno estricto de 9 a 12 horas (solo agua simple). Mantener la dieta habitual los días previos y evitar el consumo de alcohol 48 horas antes.',
    preferredMonth: 3,
    preferredHour: 8,
    preferredMin: 0,
    durationMin: 30,
    colorId: '11',
  },
  {
    id: 'R-15',
    title: 'Valoración y autoexploración testicular',
    emoji: '🩻',
    sex: 'Masculino',
    minAge: 18,
    maxAge: 45,
    factors: ['none'],
    description:
      'Revisión clínica y guía de autoexploración mensual de los testículos para detectar de forma oportuna nódulos, inflamación, varicocele o cambios de consistencia.',
    preparation:
      'Realizar baño con agua tibia antes de la autoexploración para relajar el escroto. En caso de requerir valoración médica o ultrasonido escrotal, agendar cita previa sin preparación especial.',
    preferredMonth: 6,
    preferredHour: 11,
    preferredMin: 0,
    durationMin: 30,
    colorId: '5',
  },
];

function getDatePartsInTimeZone(date, timeZone) {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const parts = formatter.formatToParts(date);
    const year = Number(parts.find((p) => p.type === 'year')?.value);
    const month = Number(parts.find((p) => p.type === 'month')?.value);
    const day = Number(parts.find((p) => p.type === 'day')?.value);
    if (year && month && day) {
      return { year, month, day };
    }
  } catch {
    // Fallback to local clock
  }
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
  };
}

function getRollingMonths(referenceDate = new Date(), timeZone = getDefaultTimeZone()) {
  const { year: curYear, month: curMonth, day: curDay } = getDatePartsInTimeZone(
    referenceDate,
    timeZone
  );
  const startOffset = curDay <= 24 ? 0 : 1;
  const slots = [];
  for (let i = 0; i < 12; i += 1) {
    const zeroBasedMonth = curMonth - 1 + startOffset + i;
    const year = curYear + Math.floor(zeroBasedMonth / 12);
    const month = (zeroBasedMonth % 12) + 1;
    const isCurrentMonth = i === 0 && startOffset === 0;
    const baseDay = isCurrentMonth ? Math.min(27, Math.max(12, curDay + 3)) : 12;
    slots.push({ year, month, baseDay });
  }
  return slots;
}

function getActiveRiskFactorKeys(profile) {
  const active = [];
  if (profile.isSedentary) active.push('sedentary');
  if (profile.riskFactors.smoking) active.push('smoking');
  if (profile.riskFactors.vaping) active.push('vaping');
  if (profile.riskFactors.alcohol) active.push('alcohol');
  if (profile.riskFactors.ultraprocessed) active.push('ultraprocessed');
  return active;
}

function generatePreventivePlan(profile, referenceDate = new Date()) {
  const { age, gender, timeZone } = profile;
  const activeRisks = getActiveRiskFactorKeys(profile);
  const rollingMonths = getRollingMonths(referenceDate, timeZone);

  const matchingRows = PREVENTIVE_MATRIX.filter((row) => {
    const sexMatches =
      row.sex === 'Ambos' ||
      (row.sex === 'Femenino' && gender === 'female') ||
      (row.sex === 'Masculino' && gender === 'male');
    if (!sexMatches) return false;
    if (age < row.minAge || age > row.maxAge) return false;
    if (row.routineByAgeSex || row.factors.includes('none') || row.factors.includes('age')) {
      return true;
    }
    return row.factors.some((f) => activeRisks.includes(f));
  });

  const slotCounts = Array(12).fill(0);

  return matchingRows.map((row) => {
    let assignedIdx = rollingMonths.findIndex((s) => s.month === row.preferredMonth);
    if (assignedIdx === -1) assignedIdx = 0;

    if (slotCounts[assignedIdx] > 0) {
      let bestIdx = assignedIdx;
      let minCount = slotCounts[assignedIdx];
      for (let i = 0; i < 12; i += 1) {
        if (slotCounts[i] < minCount) {
          minCount = slotCounts[i];
          bestIdx = i;
        }
      }
      assignedIdx = bestIdx;
    }

    const slot = rollingMonths[assignedIdx];
    const slotInMonth = slotCounts[assignedIdx];
    slotCounts[assignedIdx] += 1;

    const day = Math.min(28, slot.baseDay + slotInMonth * 10);
    const endMinutesTotal = row.preferredMin + row.durationMin;
    const endHour = row.preferredHour + Math.floor(endMinutesTotal / 60);
    const endMin = endMinutesTotal % 60;

    return {
      id: row.id,
      summary: `${row.emoji} ${row.title}`,
      description: `${row.description}\n\nPreparación e indicaciones:\n${row.preparation}`,
      start: {
        dateTime: formatToIsoWithOffset(
          slot.year,
          slot.month,
          day,
          row.preferredHour,
          row.preferredMin,
          timeZone
        ),
        timeZone,
      },
      end: {
        dateTime: formatToIsoWithOffset(slot.year, slot.month, day, endHour, endMin, timeZone),
        timeZone,
      },
      reminders: {
        overrides: [{ method: 'email', minutes: 2880 }],
      },
    };
  });
}

function formatCalendarExportTitle(summary) {
  const trimmed = summary.trim();
  return trimmed.endsWith('- UNITEC Salud') ? trimmed : `${trimmed} - UNITEC Salud`;
}

function foldIcsLine(line) {
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) return line;
  const tokens = [];
  const chars = Array.from(line);
  for (let i = 0; i < chars.length; i += 1) {
    if (chars[i] === '\\' && i + 1 < chars.length) {
      tokens.push(chars[i] + chars[i + 1]);
      i += 1;
    } else {
      tokens.push(chars[i]);
    }
  }
  const chunks = [];
  let current = '';
  let currentBytes = 0;
  for (const token of tokens) {
    const tokenBytes = encoder.encode(token).length;
    const limit = chunks.length === 0 ? 75 : 74;
    if (currentBytes + tokenBytes > limit && current.length > 0) {
      chunks.push(current);
      current = token;
      currentBytes = tokenBytes;
    } else {
      current += token;
      currentBytes += tokenBytes;
    }
  }
  if (current.length > 0) chunks.push(current);
  return chunks.join('\r\n ');
}

function generateIcsContent(events, createdAt) {
  const pad = (n) => n.toString().padStart(2, '0');
  const escapeIcsText = (str) =>
    str
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\r?\n/g, '\\n');
  const formatIcsDate = (isoStr) => {
    const d = new Date(isoStr);
    return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(
      d.getUTCHours()
    )}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
  };

  const primaryTz = events[0]?.start?.timeZone || 'America/Mexico_City';
  const lines = [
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

    const firstOverride = event.reminders?.overrides?.[0];
    if (firstOverride) {
      lines.push('BEGIN:VALARM');
      lines.push('ACTION:DISPLAY');
      lines.push(foldIcsLine(`DESCRIPTION:${escapeIcsText(exportedTitle)}`));
      lines.push(`TRIGGER:-PT${firstOverride.minutes}M`);
      lines.push('END:VALARM');
    }

    lines.push('END:VEVENT');
  });

  lines.push('END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}

function fromBase64Url(encoded) {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((encoded.length + 3) % 4);
  return Buffer.from(padded, 'base64').toString('utf8');
}

function decodeCalendarFeedToken(token) {
  const parts = token.trim().split('-');
  const rawAge = Number(parts[0]);
  const age = Number.isInteger(rawAge) ? Math.min(95, Math.max(18, rawAge)) : 30;
  const gender = parts[1] === 'm' ? 'male' : 'female';
  const isSedentary = parts[2] === '1';
  const rf = parts[3] || '0000';
  const rawTs = Number(parts[4]);
  const requestDate = Number.isFinite(rawTs) && rawTs > 0 ? new Date(rawTs) : new Date();

  let timeZone = 'America/Mexico_City';
  const rawTz = parts.slice(5).join('-');
  if (rawTz) {
    try {
      const decoded = fromBase64Url(rawTz);
      if (decoded) timeZone = decoded;
    } catch {
      timeZone = 'America/Mexico_City';
    }
  }

  return {
    profile: {
      age,
      gender,
      isSedentary,
      riskFactors: {
        smoking: rf[0] === '1',
        vaping: rf[1] === '1',
        alcohol: rf[2] === '1',
        ultraprocessed: rf[3] === '1',
      },
      timeZone,
    },
    requestDate,
  };
}

function parseCalendarRequest(rawUrl, fallbackToken) {
  const url = new URL(rawUrl || '/', 'https://localhost');
  const pathMatch = url.pathname.match(/\/api\/cal\/([A-Za-z0-9_-]+)\//);
  if (pathMatch && pathMatch[1]) {
    return decodeCalendarFeedToken(pathMatch[1]);
  }
  const queryToken = url.searchParams.get('token');
  if (queryToken) {
    return decodeCalendarFeedToken(queryToken);
  }
  const normalizedFallback = Array.isArray(fallbackToken) ? fallbackToken[0] : fallbackToken;
  if (normalizedFallback) {
    return decodeCalendarFeedToken(normalizedFallback);
  }

  const rawAge = Number(url.searchParams.get('age'));
  const age = Number.isInteger(rawAge) ? Math.min(95, Math.max(18, rawAge)) : 30;
  const gender = url.searchParams.get('g') === 'm' ? 'male' : 'female';
  const isSedentary = url.searchParams.get('sed') === '1';
  const rf = url.searchParams.get('rf') || '0000';
  const timeZone = url.searchParams.get('tz') || 'America/Mexico_City';
  const rawTs = Number(url.searchParams.get('ts'));
  const requestDate = Number.isFinite(rawTs) && rawTs > 0 ? new Date(rawTs) : new Date();

  return {
    profile: {
      age,
      gender,
      isSedentary,
      riskFactors: {
        smoking: rf[0] === '1',
        vaping: rf[1] === '1',
        alcohol: rf[2] === '1',
        ultraprocessed: rf[3] === '1',
      },
      timeZone,
    },
    requestDate,
  };
}

export default function handler(req, res) {
  const method = (req.method || 'GET').toUpperCase();

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');

  if (method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  const { profile, requestDate } = parseCalendarRequest(req.url || '/', req.query?.token);
  const icsContent = generateIcsContent(generatePreventivePlan(profile, requestDate), requestDate);
  const byteLength = Buffer.byteLength(icsContent, 'utf8');

  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', 'inline; filename="plan-preventivo-unitec.ics"');
  res.setHeader('Content-Length', String(byteLength));
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=3600');

  if (method === 'HEAD') {
    res.end();
    return;
  }

  res.end(icsContent);
}
