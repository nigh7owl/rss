// HTML-Ansichten im Stil „Schlicht“ von Books: Kopfzeile, weiße Inhaltskarte, Seitenkopf, Kästen und Zeilen.
// Jeder fremde Text läuft durch h(); Skripte kommen nur aus /static (Content-Security-Policy in src/app.js).

import { createRequire } from 'node:module';
import { addDays, longDay, relativeDay, stamp, timeOf, germanDay } from './days.js';
import { groupItems, feedName, sortCategories } from './summary.js';
import { fulltextHtml } from './fulltext.js';

const { version: APP_VERSION } = createRequire(import.meta.url)('../package.json');
export { APP_VERSION };

export const h = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// Logofarbe wie in Books (--logo in public/style.css)
export const LOGO_COLOR = '#37352f';

/** App-Symbol: RSS-Zeichen auf einer Kachel – dieselbe Kachel wie bei Books, Trailuma und Therapie-Planer. */
export function logoSvg(color = null) {
  const fill = color ? ` fill="${color}"` : '';
  return `<svg ${color ? 'xmlns="http://www.w3.org/2000/svg"' : 'class="logo" aria-hidden="true"'} viewBox="0 0 512 512"><rect class="logo-tile" width="512" height="512" rx="112"${fill}/><circle cx="156" cy="356" r="36" fill="#fff"/><path d="M156 236a120 120 0 0 1 120 120M156 136a220 220 0 0 1 220 220" fill="none" stroke="#fff" stroke-width="42" stroke-linecap="round"/></svg>`;
}
const FAVICON_HREF = `data:image/svg+xml,${encodeURIComponent(logoSvg(LOGO_COLOR))}`;

const ICON_PATHS = {
  rss: '<path d="M4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16"/><circle cx="5" cy="19" r="1"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  'chevron-left': '<path d="m15 18-6-6 6-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
  external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3"/>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>',
  check: '<path d="m5 12 5 5L20 7"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M10.9 12.1 21 2M15 8l3 3M18 5l3 3"/>',
  palette: '<path d="M12 22a10 10 0 1 1 10-10c0 2.8-2.2 4-4.5 4H15a2 2 0 0 0-1.5 3.3A1.6 1.6 0 0 1 12 22z"/><circle cx="7.5" cy="10.5" r="1.2"/><circle cx="12" cy="7" r="1.2"/><circle cx="16.5" cy="10.5" r="1.2"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  doc: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h6"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z"/>',
  warning: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
};

export function icon(name, cls = '') {
  return `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] ?? ''}</svg>`;
}

/** Baustein „Seitenkopf“: Titel, darunter die graue Metazeile; rechts optional Knöpfe. */
const pageHead = ({ title, meta = '', actions = '' }) => `<div class="page-header"><div>
    <h1>${title}</h1>
    ${meta ? `<p class="muted">${meta}</p>` : ''}
  </div>${actions ? `<div class="actions">${actions}</div>` : ''}</div>`;

/** Baustein „Leerzustand“: eine stille Zeile im Rahmen, mit Symbol. */
const emptyNote = (html, ico = 'check') => `<div class="empty">${icon(ico)}<p>${html}</p></div>`;

/** Rückmeldung nach einer Aktion (aus ?meldung=…&art=warnung). */
const flash = (msg) => (msg?.text ? `<div class="flash${msg.kind === 'warnung' ? ' warning' : ''}" role="status">${h(msg.text)}</div>` : '');

/** Knopf als kleines POST-Formular. */
const postButton = (action, label, { cls = 'btn', ico = '', back = '', title = '' } = {}) =>
  `<form class="inline-form" method="post" action="${h(action)}">${back ? `<input type="hidden" name="back" value="${h(back)}">` : ''}<button class="${cls}" type="submit"${title ? ` title="${h(title)}"` : ''}>${ico ? icon(ico) : ''}<span>${label}</span></button></form>`;

// ------------------------------------------------------------------ Grundgerüst

export function layout(ctx, { title, body, left = '', right = '', active = '' }) {
  const { settings } = ctx;
  const tri = Boolean(left || right);
  const nav = (href, key, ico, label) => `<a href="${href}"${active === key ? ' class="current" aria-current="page"' : ''} title="${label}">${icon(ico)}<span>${label}</span></a>`;
  return `<!doctype html>
<html lang="de" data-version="${h(APP_VERSION)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${h(title ? `${title} – ${settings.title}` : settings.title)}</title>
<script src="/static/theme.js"></script>
<link rel="stylesheet" href="/static/style.css?v=${h(APP_VERSION)}">
<link rel="icon" href="${FAVICON_HREF}">
</head>
<body>
<header class="topbar">
  <div class="topbar-inner">
    <a class="brand" href="/">${logoSvg()}<span>${h(settings.title)}</span></a>
    <nav class="topnav">
      ${nav('/', 'tag', 'calendar', 'Tage')}
      ${nav('/feeds', 'feeds', 'rss', 'Feeds')}
      ${nav('/einstellungen', 'einstellungen', 'settings', 'Einstellungen')}
      <button class="mode-toggle" type="button" data-mode-toggle title="Hell, Dunkel oder Automatisch" aria-label="Hell, Dunkel oder Automatisch">${icon('palette')}</button>
    </nav>
  </div>
</header>
<div class="layout${tri ? ' tri' : ''}">
  ${tri ? `<aside class="sidebar sidebar-left">${left}</aside>` : ''}
  <main class="content">${ctx.store?.writeError ? `<div class="flash warning" role="alert">${h(ctx.store.writeError)}</div>` : ''}${body}</main>
  ${tri ? `<aside class="sidebar sidebar-right">${right}</aside>` : ''}
</div>
<script src="/static/app.js" defer></script>
</body>
</html>`;
}

// ------------------------------------------------------------------ Hilfen

const field = (name, label, value, { type = 'text', hint = '', attrs = '' } = {}) =>
  `<label for="f-${name}">${label}</label><input id="f-${name}" type="${type}" name="${name}" value="${h(value)}" ${attrs}>${hint ? `<p class="hint">${hint}</p>` : ''}`;
const check = (name, label, on, hint = '') =>
  `<label class="check"><input type="checkbox" name="${name}" value="1"${on ? ' checked' : ''}><span>${label}</span></label>${hint ? `<p class="hint">${hint}</p>` : ''}`;


/** „vor 10 Min.“, „vor 3 Std.“ – älter als ein Tag: Datum und Uhrzeit. */
export function ago(ms, now, tz) {
  if (!ms) return 'noch nie';
  const min = Math.round((now - ms) / 60_000);
  if (min < 1) return 'gerade eben';
  if (min < 60) return `vor ${min} Min.`;
  if (min < 24 * 60) return `vor ${Math.round(min / 60)} Std.`;
  return stamp(ms, tz);
}

const shortTitleFmt = new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
/** Kurzer Tagestitel fürs Handy: „Sa., 28. Nov.“ */
const shortTitle = (day) => shortTitleFmt.format(new Date(`${day}T12:00:00Z`));

const hostOf = (url) => {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
};

/** Kategorie in Adressen: Name, „-“ für „ohne Kategorie“. */
const catParam = (cat) => (cat === null ? '' : `?kategorie=${encodeURIComponent(cat === '' ? '-' : cat)}`);
const catLabel = (cat) => (cat === '' ? 'Ohne Kategorie' : cat);
const dayHref = (day, cat = null) => `/tag/${day}${catParam(cat)}`;

/** Automatischer Versand als Satz für die Seitenleiste. */
function scheduleText(settings, state, now) {
  if (settings.sendMode === 'interval') {
    const next = state.lastAutoSendAt ? state.lastAutoSendAt + settings.sendHours * 3_600_000 : 0;
    const when = next > now ? ` · nächster gegen ${timeOf(next, settings.timezone)} Uhr` : '';
    return `Automatisch ${settings.sendHours === 1 ? 'jede Stunde' : `alle ${settings.sendHours} Stunden`}${when}`;
  }
  return `Automatisch täglich um ${settings.sendTime} Uhr`;
}

// ------------------------------------------------------------------ Tage

/** Linke Leiste: Kategorien (wenn es welche gibt) und die letzten Tage mit Meldungen (heute immer). */
function dayList(ctx, current, cat) {
  const { counts, today } = ctx;
  const days = [...new Set([today, ...Object.keys(counts)])].sort().reverse().slice(0, 21);
  if (!days.includes(current)) days.push(current);
  const rows = days
    .sort()
    .reverse()
    .map((d) => `<li><a href="${h(dayHref(d, cat))}"${d === current ? ' class="current" aria-current="page"' : ''}><span class="toc-t">${h(relativeDay(d, today))}</span><span class="toc-sub-count">${counts[d] ?? 0}</span></a></li>`)
    .join('');
  return `<nav class="toc-box" aria-label="Tage"><div class="toc-head">${icon('calendar')}<strong>Tage</strong><span class="toc-count">${Object.keys(counts).length}</span></div><ol>${rows}</ol></nav>`;
}

/** Kategorien mit Zählern für den Tag: als Kasten (Seitenleiste) und als Pillen (schmale Bildschirme). */
function categoryNav(day, groups, total, cat) {
  const entries = [[null, 'Alle', total], ...groups.map((g) => [g.category, catLabel(g.category), g.count])];
  if (cat !== null && !groups.some((g) => g.category === cat)) entries.push([cat, catLabel(cat), 0]);
  const on = (c) => c === cat;
  const box = `<nav class="toc-box cat-box" aria-label="Kategorien"><div class="toc-head">${icon('folder')}<strong>Kategorien</strong><span class="toc-count">${groups.filter((g) => g.category).length}</span></div><ol>${entries
    .map(([c, label, n]) => `<li><a href="${h(dayHref(day, c))}"${on(c) ? ' class="current" aria-current="page"' : ''}><span class="toc-t">${h(label)}</span><span class="toc-sub-count">${n}</span></a></li>`)
    .join('')}</ol></nav>`;
  const chips = `<nav class="chips" aria-label="Kategorien">${entries
    .map(([c, label, n]) => `<a href="${h(dayHref(day, c))}"${on(c) ? ' class="on" aria-current="page"' : ''}>${h(label)}<span>${n}</span></a>`)
    .join('')}</nav>`;
  return { box, chips };
}

/** Rechte Leiste: Aktionen, Stand der Lieferung an Books und Feeds mit Fehlern. */
function dayActions(ctx, day, back) {
  const { settings, store } = ctx;
  const sent = store.sends[day];
  const connected = Boolean(settings.booksUrl && settings.booksToken);
  let status;
  if (!connected) status = `<p>${icon('info')}<span>Noch nicht mit Books verbunden – <a href="/einstellungen">Einstellungen</a>.</span></p>`;
  else if (!sent) status = `<p>${icon('clock')}<span>Für diesen Tag noch nicht gesendet.</span></p>`;
  else if (!sent.ok) status = `<p class="warn">${icon('warning')}<span>Fehler am ${h(stamp(sent.at, settings.timezone))}: ${h(sent.error)}</span></p>`;
  else {
    status = `<p>${icon('check')}<span>Gesendet ${h(ago(sent.at, ctx.now, settings.timezone))} · ${h(plural(sent.count, 'Meldung', 'Meldungen'))}${sent.changed ? '' : ' · unverändert'}</span></p>
      ${sent.href ? `<p>${icon('external')}<a href="${h(sent.href)}" target="_blank" rel="noopener">In Books öffnen</a></p>` : ''}`;
  }
  const auto = connected && settings.autoSend ? `<p>${icon('clock')}<span>${h(scheduleText(settings, store.state, ctx.now))}</span></p>` : '';
  const broken = store.feeds.filter((f) => f.error);
  const errors = broken.length
    ? `<div class="panel"><h4>${icon('warning')}Feeds</h4>${broken
        .map((f) => `<p class="warn">${icon('warning')}<span><a href="/feeds/${h(f.id)}">${h(feedName(f))}</a>: ${h(f.error)}</span></p>`)
        .join('')}</div>`
    : '';
  return `<div class="panel actions-panel">
    <h4>Aktionen</h4>
    <div class="actions">
      ${connected ? postButton(`/tag/${day}/senden`, 'An Books senden', { cls: 'btn primary', ico: 'send', back }) : ''}
      <a class="btn" href="/markdown/${day}" download>${icon('download')}<span>Markdown herunterladen</span></a>
    </div>
    <div class="actions">
      ${postButton('/abrufen', 'Feeds jetzt abrufen', { ico: 'refresh', back })}
    </div>
  </div>
  <div class="panel books-panel">
    <h4>${icon('book')}Books</h4>
    ${status}${auto}
  </div>${errors}`;
}

/** Eine Meldung als Zeile: Uhrzeit, Titel (Link zum Original), optional Feed-Pille, Kurztext und Volltext-Link. */
function itemRow(item, tz, { feed = null } = {}) {
  const pill = feed ? `<span class="item-feed">${h(feedName(feed))}</span>` : '';
  const line = `<span class="item-line"><span class="item-time">${h(timeOf(item.time, tz))}</span><span class="item-t">${h(item.title)}</span>${pill}</span>`;
  const sum = item.summary && item.summary !== item.title ? `<span class="item-sum">${h(item.summary)}</span>` : '';
  const main = item.link
    ? `<a class="item" href="${h(item.link)}" target="_blank" rel="noopener noreferrer">${line}${sum}</a>`
    : `<span class="item">${line}${sum}</span>`;
  const full = item.content ? `<a class="item-full" href="/meldung/${h(item.id)}" title="Volltext lesen">${icon('doc')}<span class="sr">Volltext lesen</span></a>` : '';
  return `<li>${main}${full}</li>`;
}

/** Kasten eines Feeds (einklappbar). */
function feedBox(feed, items, tz) {
  const off = feed.inSummary === false ? '<span class="pill">nicht in Books</span>' : '';
  return `<details class="toc-box feed-box" open><summary class="toc-head">${icon('chevron', 'chev')}<strong>${h(feedName(feed))}</strong>${off}<span class="toc-count">${items.length}</span></summary><ol>${items
    .map((i) => itemRow(i, tz))
    .join('')}</ol></details>`;
}

export function dayView(ctx, day, { markdown, msg, category = null }) {
  const { store, settings, today, now } = ctx;
  const tz = settings.timezone;
  const items = store.itemsOfDay(day);
  const groups = groupItems(items, store.feeds);
  const named = store.categories().length > 0;
  const cat = named ? category : null;
  const shown = cat === null ? groups : groups.filter((g) => g.category === cat);
  const shownItems = shown.flatMap((g) => g.feeds.flatMap((f) => f.items)).sort((a, b) => a.time - b.time);
  const feedCount = shown.reduce((n, g) => n + g.feeds.length, 0);
  const back = dayHref(day, cat);

  const nav = `<a class="btn" href="${h(dayHref(addDays(day, -1), cat))}" title="Vortag">${icon('chevron-left')}<span class="sr">Vortag</span></a>${
    day < today ? `<a class="btn" href="${h(dayHref(addDays(day, 1), cat))}" title="Folgetag">${icon('chevron')}<span class="sr">Folgetag</span></a>` : ''}${
    day !== today ? `<a class="btn" href="${h(dayHref(today, cat))}">Heute</a>` : ''}`;
  const last = store.state.lastRefresh ? ` · abgerufen ${h(ago(store.state.lastRefresh, now, tz))}` : '';
  const meta =
    cat === null
      ? `${h(plural(items.length, 'Meldung', 'Meldungen'))} · ${h(plural(feedCount, 'Feed', 'Feeds'))}${last}`
      : `${h(catLabel(cat))} · ${h(plural(shownItems.length, 'Meldung', 'Meldungen'))} aus ${h(plural(feedCount, 'Feed', 'Feeds'))} · <a href="${h(dayHref(day))}">alle Kategorien</a>`;

  let content;
  if (!store.feeds.length) content = emptyNote('Noch keine Feeds abonniert – <a href="/feeds">Feed hinzufügen</a>.', 'rss');
  else if (!shownItems.length) content = emptyNote(cat === null ? 'An diesem Tag gibt es keine Meldungen.' : `An diesem Tag gibt es in „${h(catLabel(cat))}“ keine Meldungen.`, 'check');
  else {
    // Nach Feeds: je Kategorie eine Zwischenüberschrift, darunter die Feeds
    const byFeed = shown
      .map((g) => {
        const head = named && cat === null
          ? `<h2 class="cat-title">${h(catLabel(g.category))}<span class="toc-count">${g.count}</span><a class="more" href="${h(dayHref(day, g.category))}">nur diese Kategorie</a></h2>`
          : '';
        return head + g.feeds.map((f) => feedBox(f.feed, f.items, tz)).join('');
      })
      .join('');
    // Nach Uhrzeit: je Kategorie eine Liste, der Feed als Pille
    const timeBox = (label, list) =>
      `<section class="toc-box feed-box"><div class="toc-head">${icon(named ? 'folder' : 'clock')}<strong>${h(label)}</strong><span class="toc-count">${list.length}</span></div><ol>${list
        .map((i) => itemRow(i, tz, { feed: store.feed(i.feed) }))
        .join('')}</ol></section>`;
    const byTime = named
      ? shown.map((g) => timeBox(catLabel(g.category), g.feeds.flatMap((f) => f.items).sort((a, b) => a.time - b.time))).join('')
      : timeBox('Alle Meldungen', shownItems);
    const seg = (key, options) =>
      `<div class="seg" role="group">${options.map(([value, label]) => `<button type="button" data-set="${key}:${value}">${label}</button>`).join('')}</div>`;
    const toolbar = `<div class="toolbar">${seg('view', [['feeds', 'Nach Feeds'], ['zeit', 'Nach Uhrzeit']])}${seg('text', [['kompakt', 'Kompakt'], ['voll', 'Mit Kurztext']])}</div>`;
    content = `${toolbar}<div class="by-feed">${byFeed}</div><div class="by-time">${byTime}</div>`;
  }
  const cats = named ? categoryNav(day, groups, items.length, cat) : { box: '', chips: '' };
  const preview = store.feeds.length
    ? `<details class="md-preview"><summary>Markdown für Books ansehen</summary><pre>${h(markdown)}</pre></details>`
    : '';
  const title = `<span class="long-day">${h(longDay(day))}</span><span class="short-day">${h(shortTitle(day))}</span>`;
  const body = `${flash(msg)}
  ${pageHead({ title, meta, actions: nav })}
  ${cats.chips}
  ${content}
  ${preview}`;
  return layout(ctx, { title: germanDay(day), body, left: `<div>${cats.box}${dayList(ctx, day, cat)}</div>`, right: dayActions(ctx, day, back), active: 'tag' });
}

// ------------------------------------------------------------------ Meldung (Volltext)

export function itemView(ctx, item) {
  const { store, settings } = ctx;
  const tz = settings.timezone;
  const feed = store.feed(item.feed);
  const text = item.content ? fulltextHtml(item.content, item.link) : '';
  const actions = `${item.link ? `<a class="btn" href="${h(item.link)}" target="_blank" rel="noopener noreferrer">${icon('external')}<span>Original öffnen</span></a>` : ''}`;
  const body = `<p class="crumb"><a href="${h(dayHref(item.day))}">${icon('chevron-left')}${h(longDay(item.day))}</a></p>
  ${pageHead({ title: h(item.title), meta: `${h(feedName(feed))} · ${h(stamp(item.time, tz))} Uhr`, actions })}
  <article class="fulltext">${text || `<p>${h(item.summary || 'Für diese Meldung liefert der Feed keinen Text.')}</p>`}</article>`;
  return layout(ctx, { title: item.title, body, active: 'tag' });
}

// ------------------------------------------------------------------ Feeds

const categoryList = (store) => `<datalist id="kategorien">${store.categories().map((c) => `<option value="${h(c)}">`).join('')}</datalist>`;

export function feedsView(ctx, { msg, value = '', category = '' }) {
  const { store, settings, now } = ctx;
  const tz = settings.timezone;
  const counts = {};
  for (const i of store.items) counts[i.feed] = (counts[i.feed] ?? 0) + 1;
  const named = store.categories().length > 0;
  const byCat = new Map();
  for (const f of store.feeds) {
    const c = String(f.category ?? '').trim();
    if (!byCat.has(c)) byCat.set(c, []);
    byCat.get(c).push(f);
  }
  const row = (f) => {
    const meta = f.error
      ? `Abruf ${h(ago(f.lastFetch, now, tz))} fehlgeschlagen: ${h(f.error)}`
      : `<span class="host">${h(hostOf(f.site || f.url))}</span> · ${h(plural(counts[f.id] ?? 0, 'Meldung', 'Meldungen'))} · abgerufen ${h(ago(f.lastOk, now, tz))}`;
    const pills = `${f.inSummary === false ? '<span class="pill">nicht in Books</span>' : ''}${f.fulltext ? '<span class="pill">Volltext an Books</span>' : ''}`;
    return `<li class="feed-row${f.error ? ' err' : ''}">
      <div class="feed-main">${icon(f.error ? 'warning' : 'rss')}<div>
        <strong><a href="/feeds/${h(f.id)}">${h(feedName(f))}</a></strong>
        <span class="small meta">${meta}</span>
      </div></div>${pills}
      <a class="btn small" href="/feeds/${h(f.id)}">${icon('edit')}<span>Bearbeiten</span></a>
    </li>`;
  };
  const boxes = sortCategories([...byCat.keys()])
    .map((c) => {
      const list = byCat.get(c).sort((a, b) => feedName(a).localeCompare(feedName(b), 'de', { sensitivity: 'base' }));
      const label = named ? catLabel(c) : 'Abonniert';
      return `<section class="toc-box"><div class="toc-head">${icon(named ? 'folder' : 'rss')}<strong>${h(label)}</strong><span class="toc-count">${list.length}</span></div><ul class="feed-list">${list.map(row).join('')}</ul></section>`;
    })
    .join('');
  const broken = store.feeds.filter((f) => f.error);
  const warning = broken.length
    ? `<div class="flash warning">${h(plural(broken.length, 'Feed', 'Feeds'))} mit Fehler: ${broken.map((f) => `<a href="/feeds/${h(f.id)}">${h(feedName(f))}</a> – ${h(f.error)}`).join(' · ')}</div>`
    : '';
  const list = store.feeds.length ? boxes : emptyNote('Noch keine Feeds. Trage oben die Adresse eines Feeds oder einer Webseite ein.', 'rss');
  const catMeta = named ? ` in ${h(plural(store.categories().length, 'Kategorie', 'Kategorien'))}` : '';
  const body = `${flash(msg)}
  ${pageHead({
    title: 'Feeds',
    meta: `${h(plural(store.feeds.length, 'Feed', 'Feeds'))}${catMeta} · ${h(plural(store.items.length, 'Meldung', 'Meldungen'))} · alle ${h(settings.refreshMinutes)} Minuten abgerufen`,
    actions: store.feeds.length ? postButton('/abrufen', 'Jetzt abrufen', { ico: 'refresh', back: '/feeds' }) : '',
  })}
  ${warning}
  <form class="add-feed" method="post" action="/feeds">
    <label for="feed-url" class="sr">Adresse des Feeds oder der Webseite</label>
    <input id="feed-url" type="url" name="url" value="${h(value)}" placeholder="https://… (Feed oder Webseite)" required autocomplete="off">
    <label for="feed-cat" class="sr">Kategorie (optional)</label>
    <input id="feed-cat" class="cat-in" name="category" value="${h(category)}" list="kategorien" placeholder="Kategorie" maxlength="40" autocomplete="off">
    <button class="btn primary" type="submit">${icon('plus')}<span>Hinzufügen</span></button>
  </form>
  ${categoryList(store)}
  ${list}`;
  return layout(ctx, { title: 'Feeds', body, active: 'feeds' });
}

export function feedEditView(ctx, feed, { msg } = {}) {
  const { store, settings } = ctx;
  const items = store.items.filter((i) => i.feed === feed.id);
  const withText = items.filter((i) => i.content).length;
  const cats = store.categories();
  const textHint = items.length
    ? `${withText === 0 ? 'Bisher hat keine Meldung dieses Feeds einen Volltext.' : `${withText} von ${items.length} Meldungen dieses Feeds ${withText === 1 ? 'hat' : 'haben'} einen Volltext.`} In rss lässt er sich immer lesen; mit diesem Schalter kommt er auch in die Zusammenfassung (die Seite wird dadurch länger).`
    : 'Liefert der Feed den ganzen Artikel mit, kommt er in die Zusammenfassung.';
  const body = `<div class="form-card">
  <h1>${icon('rss')}Feed bearbeiten</h1>
  ${flash(msg)}
  <form method="post" action="/feeds/${h(feed.id)}">
    ${field('name', 'Name', feed.name || feed.title, { attrs: `maxlength="80" placeholder="${h(feed.title)}"`, hint: `So heißt der Feed in rss und in der Zusammenfassung. Im Feed selbst: „${h(feed.title)}“.` })}
    ${field('category', 'Kategorie', feed.category ?? '', { attrs: 'maxlength="40" list="kategorien" autocomplete="off"', hint: `Leer lassen für „ohne Kategorie“. Eine neue Kategorie einfach eintippen.${cats.length ? ` Vorhanden: ${cats.map(h).join(', ')}.` : ''}` })}
    ${categoryList(store)}
    ${check('inSummary', 'In die Tageszusammenfassung für Books aufnehmen', feed.inSummary !== false)}
    ${check('fulltext', 'Volltext an Books senden, sofern der Feed ihn liefert', Boolean(feed.fulltext), textHint)}
    <label>Adresse</label><div class="readonly">${h(feed.url)}</div>
    <p class="hint">${h(plural(items.length, 'Meldung', 'Meldungen'))} · zuletzt abgerufen ${h(stamp(feed.lastOk, settings.timezone))} · abonniert seit ${h(stamp(feed.added, settings.timezone))}${feed.error ? `<br><span class="warn">Letzter Abruf fehlgeschlagen: ${h(feed.error)}</span>` : ''}</p>
    <div class="actions form-actions"><button class="btn primary" type="submit">${icon('check')}<span>Speichern</span></button><a class="btn" href="/feeds">Abbrechen</a></div>
  </form>
  <div class="danger-zone"><p>Abbestellen löscht auch ${items.length === 1 ? 'die eine Meldung' : `die ${items.length} Meldungen`} dieses Feeds.</p>${postButton(`/feeds/${feed.id}/entfernen`, 'Abbestellen', { cls: 'btn small danger-text', ico: 'trash' })}</div>
</div>`;
  return layout(ctx, { title: `${feedName(feed)} bearbeiten`, body, active: 'feeds' });
}

// ------------------------------------------------------------------ Einstellungen

export function settingsView(ctx, { msg, info = null }) {
  const s = ctx.settings;
  const tokenHint = s.booksToken
    ? `Gespeichert (<code>${h(s.booksToken.slice(0, 10))}…</code>). Leer lassen, um ihn zu behalten.`
    : 'In Books unter <em>Konto → Quellen und Webclipper</em> eine <strong>Quelle</strong> anlegen (z. B. „RSS“) und den Schlüssel hier eintragen.';
  const connection = info
    ? `<div class="flash" role="status">Verbunden mit Books: Quelle „${h(info.name)}“ von ${h(info.user)}, Zielordner „${h(info.folder)}“.</div>`
    : '';
  const body = `<div class="form-card settings">
  <h1>${icon('settings')}Einstellungen</h1>
  ${flash(msg)}${connection}
  <form method="post" action="/einstellungen">
    <h2>${icon('book')}Books</h2>
    <p class="settings-info">${icon('info')}<span>Die Zusammenfassung geht über die Schnittstelle „Quellen und Webclipper“ von Books an den Zielordner der Quelle. Books speichert nur, wenn sich etwas geändert hat; der vorige Stand bleibt im Versionsverlauf. Mit „Im Tagebuch einbetten“ erscheint sie in der täglichen Notiz (braucht in Books „Quellen im Tagebuch“).</span></p>
    ${field('booksUrl', 'Adresse von Books', s.booksUrl, { type: 'url', attrs: 'placeholder="http://nas:3000"', hint: 'Ohne HTTPS geht der Schlüssel im Klartext über das Netz.' })}
    ${field('booksToken', 'Schlüssel der Quelle', '', { type: 'password', attrs: `autocomplete="new-password" placeholder="${s.booksToken ? '••••••••' : 'books_…'}"`, hint: tokenHint })}
    ${s.booksToken ? check('removeToken', 'Schlüssel entfernen') : ''}
    ${field('booksPath', 'Pfad im Zielordner', s.booksPath, { hint: 'Platzhalter: <code>{jahr}</code>, <code>{monat}</code> (11), <code>{monatsname}</code> (November), <code>{tag}</code>, <code>{datum}</code> (JJJJ-MM-TT). Standard: im Regal der Quelle ein Buch je Jahr, darin ein Kapitel je Monat und eine Seite je Tag.' })}
    ${check('booksDaily', 'Im Tagebuch von Books einbetten', s.booksDaily, 'Setzt <code>daily: JJJJ-MM-TT</code> im Frontmatter.')}
    ${check('booksExcerpts', 'Kurztext unter jeder Meldung', s.booksExcerpts)}
    ${field('appUrl', 'Eigene Adresse (optional)', s.appUrl, { type: 'url', attrs: 'placeholder="http://nas:3001"', hint: 'Dann zeigt Books „Original öffnen“ mit einem Link auf den Tag hier.' })}

    <h2>${icon('clock')}Zeitplan</h2>
    ${check('autoSend', 'Automatisch an Books senden', s.autoSend)}
    <fieldset class="choice">
      <legend class="sr">Wann senden</legend>
      <label class="check"><input type="radio" name="sendMode" value="daily"${s.sendMode !== 'interval' ? ' checked' : ''}><span>Einmal am Tag um</span><input class="inline-in" type="time" name="sendTime" value="${h(s.sendTime)}" aria-label="Uhrzeit"><span>Uhr</span></label>
      <label class="check"><input type="radio" name="sendMode" value="interval"${s.sendMode === 'interval' ? ' checked' : ''}><span>Alle</span><input class="inline-in num" type="number" name="sendHours" min="1" max="24" value="${h(s.sendHours)}" aria-label="Stunden"><span>Stunden</span></label>
    </fieldset>
    <p class="hint">Einmal am Tag: sendet den Tag und – für Nachzügler – den Vortag. Alle … Stunden: sendet den laufenden Tag immer wieder, beim ersten Mal nach Mitternacht auch den Vortag; Books legt nur dann eine neue Version an, wenn sich etwas geändert hat. Läuft das Programm zur Zeit des Versands nicht, wird beim nächsten Start nachgeholt.</p>
    ${field('refreshMinutes', 'Feeds abrufen alle … Minuten', s.refreshMinutes, { type: 'number', attrs: 'min="5" max="1440"' })}

    <h2>${icon('calendar')}Allgemein</h2>
    ${field('title', 'Name', s.title)}
    ${field('timezone', 'Zeitzone', s.timezone, { hint: 'Bestimmt, zu welchem Tag eine Meldung gehört, z. B. <code>Europe/Berlin</code>.' })}
    ${field('keepDays', 'Meldungen aufbewahren (Tage)', s.keepDays, { type: 'number', attrs: 'min="1" max="3650"' })}

    <div class="actions form-actions"><button class="btn primary" type="submit">${icon('check')}<span>Speichern</span></button></div>
  </form>
  ${s.booksUrl && s.booksToken ? `<form method="post" action="/einstellungen/pruefen"><button class="btn" type="submit">${icon('key')}<span>Verbindung zu Books prüfen</span></button></form>` : ''}
</div>`;
  return layout(ctx, { title: 'Einstellungen', body, active: 'einstellungen' });
}

// ------------------------------------------------------------------ Fehler

export function errorView(ctx, status, message) {
  const body = `<div class="empty error"><h1>${status === 404 ? 'Nicht gefunden' : 'Das hat nicht geklappt'}</h1><p>${h(message)}</p><p><a class="btn" href="/">Zur Startseite</a></p></div>`;
  return layout(ctx, { title: 'Fehler', body });
}
