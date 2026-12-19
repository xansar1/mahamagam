import fs from 'node:fs/promises';
import path from 'node:path';

// Lists the event posters in assets/events/. A poster is named
// YYYY-MM-DD_short-name.(jpg|jpeg|png|webp); an optional JSON file with the same name holds details.
const EVENTS_DIR = path.join(process.cwd(), 'assets', 'events');
const POSTER = /^(\d{4}-\d{2}-\d{2})_([a-z0-9-]+)\.(jpe?g|png|webp)$/i;
const FIELDS = ['title', 'subtitle', 'time', 'place', 'description', 'map', 'end'];

function titleFromSlug(slug) {
  return slug.split('-').filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
}

async function readDetails(base) {
  try {
    const raw = JSON.parse(await fs.readFile(path.join(EVENTS_DIR, `${base}.json`), 'utf8'));
    const out = {};
    for (const key of FIELDS) if (typeof raw[key] === 'string' && raw[key].trim()) out[key] = raw[key].trim().slice(0, 1200);
    if (out.end && !/^\d{4}-\d{2}-\d{2}$/.test(out.end)) delete out.end;
    if (out.map && !/^https:\/\//i.test(out.map)) delete out.map;
    return out;
  } catch {
    return {};
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=600');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const files = await fs.readdir(EVENTS_DIR);
    const events = [];
    for (const file of files) {
      const m = file.match(POSTER);
      if (!m) continue;
      const [, date, slug] = m;
      const base = file.replace(/\.[^.]+$/, '');
      const details = await readDetails(base);
      events.push({ id: base, date, slug, poster: `assets/events/${file}`, title: details.title || titleFromSlug(slug), ...details });
    }
    events.sort((a, b) => a.date.localeCompare(b.date));
    return res.status(200).json({ events });
  } catch (error) {
    console.error('events list error', error);
    return res.status(200).json({ events: [] });
  }
}
