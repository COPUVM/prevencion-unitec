import { generateIcsFromRequestUrl } from '../src/utils/calendarFeed';

export default function handler(
  req: { method?: string; url?: string },
  res: {
    statusCode: number;
    setHeader(name: string, value: string): void;
    end(chunk?: string): void;
  }
) {
  const method = (req.method || 'GET').toUpperCase();

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');

  if (method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  const icsContent = generateIcsFromRequestUrl(req.url || '/');
  const byteLength = Buffer.byteLength(icsContent, 'utf8');

  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', 'inline; filename="plan-preventivo-unitec.ics"');
  res.setHeader('Content-Length', String(byteLength));
  res.setHeader('Cache-Control', 'public, max-age=3600');

  if (method === 'HEAD') {
    res.end();
    return;
  }

  res.end(icsContent);
}
