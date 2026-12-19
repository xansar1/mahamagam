/* Mahamagham events — reads posters from assets/events/ (see assets/events/README.md).
   Fills the home page "Upcoming event" card (#home-upcoming) and the Events page (#events-upcoming, #events-past). */
(function () {
  const REPO_API = 'https://api.github.com/repos/xansar1/mahamagam/contents/assets/events?ref=main';
  const POSTER = /^(\d{4}-\d{2}-\d{2})_([a-z0-9-]+)\.(jpe?g|png|webp)$/i;
  const API_BASE = String(window.MAHAMAGHAM_API_BASE || '').replace(/\/+$/, '');
  const TZ = 'Asia/Kolkata';

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const titleFromSlug = slug => slug.split('-').filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
  const todayIST = () => new Date().toLocaleDateString('en-CA', { timeZone: TZ });
  const asDate = d => new Date(`${d}T12:00:00+05:30`);
  const fmt = (d, opts) => asDate(d).toLocaleDateString('en-IN', { timeZone: TZ, ...opts });
  const longDate = d => fmt(d, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const dateRange = e => e.end && e.end !== e.date ? `${fmt(e.date, { day: 'numeric', month: 'short' })} – ${longDate(e.end)}` : longDate(e.date);
  const daysUntil = d => Math.round((asDate(d) - asDate(todayIST())) / 86400000);
  function relative(e) {
    const n = daysUntil(e.date);
    if (n <= 0) return e.end && daysUntil(e.end) > 0 ? 'Happening now' : 'Today';
    if (n === 1) return 'Tomorrow';
    return `In ${n} days`;
  }
  const isMl = s => /[\u0D00-\u0D7F]/.test(s || '');
  const langAttr = s => isMl(s) ? ' lang="ml"' : '';

  async function fromApi() {
    const r = await fetch(`${API_BASE}/api/events`, { headers: { Accept: 'application/json' } });
    if (!r.ok) throw new Error(`events api ${r.status}`);
    const data = await r.json();
    if (!Array.isArray(data.events)) throw new Error('bad events payload');
    return data.events;
  }

  async function fromGitHub() {
    const r = await fetch(REPO_API, { headers: { Accept: 'application/vnd.github+json' } });
    if (!r.ok) throw new Error(`github ${r.status}`);
    const files = await r.json();
    const names = new Set(files.map(f => f.name));
    const events = await Promise.all(files.map(async f => {
      const m = f.name.match(POSTER);
      if (!m) return null;
      const base = f.name.replace(/\.[^.]+$/, '');
      let details = {};
      if (names.has(`${base}.json`)) {
        try { details = await (await fetch(`assets/events/${base}.json`)).json(); } catch { details = {}; }
      }
      if (details.map && !/^https:\/\//i.test(details.map)) delete details.map;
      if (details.end && !/^\d{4}-\d{2}-\d{2}$/.test(details.end)) delete details.end;
      return { id: base, date: m[1], slug: m[2], poster: `assets/events/${f.name}`, ...details, title: details.title || titleFromSlug(m[2]) };
    }));
    return events.filter(Boolean).sort((a, b) => a.date.localeCompare(b.date));
  }

  async function loadEvents() {
    try { return await fromApi(); } catch { return await fromGitHub(); }
  }

  function split(events) {
    const today = todayIST();
    const upcoming = events.filter(e => (e.end || e.date) >= today).sort((a, b) => a.date.localeCompare(b.date));
    const past = events.filter(e => (e.end || e.date) < today).sort((a, b) => b.date.localeCompare(a.date));
    return { upcoming, past };
  }

  const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 7l5 5-5 5"/></svg>';

  /* ---------- Home page card ---------- */
  function renderHome(box, upcoming) {
    if (!upcoming.length) { box.hidden = true; return; }
    const e = upcoming[0];
    const meta = [dateRange(e), e.time, e.place].filter(Boolean);
    const more = upcoming.length - 1;
    box.innerHTML = `<div class="shell upcoming-teaser-inner">
      <a class="upcoming-card" href="events.html#${esc(e.id)}">
        <span class="upcoming-thumb"><img src="${esc(e.poster)}" alt="" loading="lazy"></span>
        <span class="upcoming-body">
          <span class="upcoming-kicker"><i></i>Upcoming event · ${esc(relative(e))}</span>
          <strong${langAttr(e.title)}>${esc(e.title)}</strong>
          <span class="upcoming-meta">${meta.map(m => `<span${langAttr(m)}>${esc(m)}</span>`).join('')}</span>
        </span>
        <span class="upcoming-cta">View event ${arrow}</span>
      </a>
      <a class="upcoming-all" href="events.html">${more > 0 ? `+${more} more upcoming · ` : ''}All events →</a>
    </div>`;
    box.hidden = false;
  }

  /* ---------- Events page ---------- */
  function featureCard(e) {
    const url = new URL(`events.html#${e.id}`, location.href).href;
    const share = `https://wa.me/?text=${encodeURIComponent(`${e.title} — ${dateRange(e)}${e.time ? ', ' + e.time : ''}\n${url}`)}`;
    return `<article class="event-feature" id="${esc(e.id)}" data-reveal>
      <button class="event-poster" type="button" data-poster="${esc(e.poster)}" data-title="${esc(e.title)}" aria-label="Open poster: ${esc(e.title)}">
        <img src="${esc(e.poster)}" alt="${esc(e.title)} poster" loading="lazy">
        <span class="event-zoom">Tap to enlarge</span>
      </button>
      <div class="event-body">
        <div class="event-date-row">
          <span class="event-datebox"><b>${fmt(e.date, { day: 'numeric' })}</b><small>${fmt(e.date, { month: 'short' })}</small></span>
          <span class="event-chip">${esc(relative(e))}</span>
        </div>
        <h2${langAttr(e.title)}>${esc(e.title)}</h2>
        ${e.subtitle ? `<p class="event-subtitle"${langAttr(e.subtitle)}>${esc(e.subtitle)}</p>` : ''}
        <ul class="event-meta">
          <li><small>Date</small><span>${esc(dateRange(e))}</span></li>
          ${e.time ? `<li><small>Time</small><span${langAttr(e.time)}>${esc(e.time)}</span></li>` : ''}
          ${e.place ? `<li><small>Place</small><span${langAttr(e.place)}>${esc(e.place)}</span></li>` : ''}
        </ul>
        ${e.description ? `<p class="event-desc"${langAttr(e.description)}>${esc(e.description)}</p>` : ''}
        <div class="event-actions">
          ${e.map ? `<a class="btn btn-gold" href="${esc(e.map)}" target="_blank" rel="noopener">Get directions ${arrow}</a>` : ''}
          <a class="btn btn-soft" href="${esc(share)}" target="_blank" rel="noopener">Share on WhatsApp</a>
          <a class="event-link" href="${esc(e.poster)}" download>Download poster ↓</a>
        </div>
      </div>
    </article>`;
  }

  function pastCard(e) {
    return `<button class="event-past" id="${esc(e.id)}" type="button" data-poster="${esc(e.poster)}" data-title="${esc(e.title)}" data-reveal>
      <span class="event-past-img"><img src="${esc(e.poster)}" alt="" loading="lazy"></span>
      <small>${esc(dateRange(e))}</small>
      <strong${langAttr(e.title)}>${esc(e.title)}</strong>
    </button>`;
  }

  function lightbox() {
    let dlg = document.querySelector('.event-lightbox');
    if (dlg) return dlg;
    dlg = document.createElement('dialog');
    dlg.className = 'event-lightbox';
    dlg.innerHTML = '<button class="event-lightbox-close" type="button" aria-label="Close">×</button><img alt="">';
    dlg.addEventListener('click', ev => { if (ev.target === dlg || ev.target.closest('.event-lightbox-close')) dlg.close(); });
    document.body.appendChild(dlg);
    return dlg;
  }

  function bindPosters(root) {
    root.addEventListener('click', ev => {
      const btn = ev.target.closest('[data-poster]');
      if (!btn) return;
      const dlg = lightbox();
      const img = dlg.querySelector('img');
      img.src = btn.dataset.poster; img.alt = `${btn.dataset.title} poster`;
      if (dlg.showModal) dlg.showModal(); else window.open(btn.dataset.poster, '_blank');
    });
  }

  function reveal(root) {
    root.querySelectorAll('[data-reveal]').forEach(el => el.classList.add('revealed'));
  }

  function renderPage(upBox, pastBox, { upcoming, past }) {
    upBox.innerHTML = upcoming.length
      ? upcoming.map(featureCard).join('')
      : `<div class="event-empty"><h3>No upcoming events right now</h3><p>New events will appear here as soon as they are announced. Follow Mahamagham on Instagram or WhatsApp for updates.</p></div>`;
    if (pastBox) {
      pastBox.innerHTML = past.length ? past.map(pastCard).join('') : '<p class="event-none">Past events will be listed here.</p>';
    }
    [upBox, pastBox].filter(Boolean).forEach(b => { bindPosters(b); reveal(b); });
    const target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) {
      setTimeout(() => { target.scrollIntoView({ behavior: 'smooth', block: 'start' }); target.classList.add('event-flash'); }, 120);
    }
  }

  async function init() {
    const home = document.getElementById('home-upcoming');
    const upBox = document.getElementById('events-upcoming');
    const pastBox = document.getElementById('events-past');
    if (!home && !upBox) return;
    let groups;
    try {
      groups = split(await loadEvents());
    } catch (err) {
      console.warn('Could not load events', err);
      if (home) home.hidden = true;
      if (upBox) upBox.innerHTML = '<div class="event-empty"><h3>Events could not be loaded</h3><p>Please refresh the page in a moment.</p></div>';
      return;
    }
    if (home) renderHome(home, groups.upcoming);
    if (upBox) renderPage(upBox, pastBox, groups);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
