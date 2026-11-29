// Tageszusammenfassung als Markdown für Books: alle Meldungen eines Tages, nach Kategorie und Feed gegliedert.
//
// In Books: Zielordner der Quelle (Regal) → Buch je Jahr → Kapitel je Monat → Seite je Tag.
// Frontmatter: `title` (der Tag), `order` (Tag im Monat – sortiert die Seiten im Monatskapitel; in der täglichen
// Notiz zählt `order` nur innerhalb des Kastens dieser Quelle), auf Wunsch `daily` (Books bettet die Seite dann in die
// tägliche Notiz ein, siehe „Quellen im Tagebuch“ in Books), dazu `tags`, `meldungen` und `feeds`. `source` und
// `source_updated` ergänzt Books selbst.

import { longDay, timeOf } from './days.js';
import { fulltextMarkdown } from './fulltext.js';

/**
 * Text für Markdown entschärfen – auch Obsidian-Syntax, die Books versteht: #tags, [[Links]], $Formeln$,
 * ==Hervorhebung==, %%Kommentare%%.
 */
export function mdEscape(value) {
  return String(value ?? '')
    .replace(/[\\`*_[\]<>|$~]/g, '\\$&')
    .replace(/(^|\s)#/g, '$1\\#')
    .replace(/==/g, '=\\=')
    .replace(/%%/g, '%\\%')
    .replace(/^(\s*)([-+]|\d+[.)])(\s)/, '$1\\$2$3');
}

/** Adresse für einen Markdown-Link: Leerzeichen und Klammern kodieren. */
export const mdUrl = (url) => String(url).replace(/[\s()<>]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`);

/** YAML-Wert in doppelten Anführungszeichen. */
const yamlString = (value) => JSON.stringify(String(value));

const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

/**
 * Pfad der Zusammenfassung in Books: {jahr}, {monat} (11), {monatsname} (November), {tag} (20), {datum} (JJJJ-MM-TT).
 * Standard „{jahr}/{monat} {monatsname}/…“: Books zeigt den Ordner „11 November“ als Kapitel „November“ und sortiert
 * ihn nach der Zahl vorn.
 */
export function summaryPath(pattern, day) {
  const [jahr, monat, tag] = day.split('-');
  return pattern
    .replaceAll('{jahr}', jahr)
    .replaceAll('{monatsname}', MONTHS[Number(monat) - 1])
    .replaceAll('{monat}', monat)
    .replaceAll('{tag}', tag)
    .replaceAll('{datum}', day);
}

/** Anzeigename eines Feeds: eigener Name, sonst der Titel aus dem Feed. */
export const feedName = (feed) => String(feed?.name || feed?.title || '');

/** Kategorie eines Feeds ('' = ohne Kategorie). */
export const feedCategory = (feed) => String(feed?.category ?? '').trim();

const byName = (a, b) => a.localeCompare(b, 'de', { sensitivity: 'base' });

/** Kategorien sortieren: alphabetisch, „ohne Kategorie“ ('') am Ende. */
export const sortCategories = (list) => [...list].sort((a, b) => (a === '' ? 1 : b === '' ? -1 : byName(a, b)));

/**
 * Meldungen nach Kategorie und Feed gruppieren: [{ category, count, feeds: [{ feed, items }] }].
 * Kategorien alphabetisch (ohne Kategorie zuletzt), darin die Feeds alphabetisch. `summaryOnly` lässt Feeds weg,
 * die nicht in die Zusammenfassung sollen.
 */
export function groupItems(items, feeds, { summaryOnly = false } = {}) {
  const byId = new Map(feeds.filter((f) => !summaryOnly || f.inSummary !== false).map((f) => [f.id, f]));
  const groups = new Map();
  for (const item of items) {
    const feed = byId.get(item.feed);
    if (!feed) continue;
    const cat = feedCategory(feed);
    if (!groups.has(cat)) groups.set(cat, new Map());
    const inCat = groups.get(cat);
    if (!inCat.has(feed.id)) inCat.set(feed.id, { feed, items: [] });
    inCat.get(feed.id).items.push(item);
  }
  return sortCategories([...groups.keys()]).map((category) => {
    const list = [...groups.get(category).values()].sort((a, b) => byName(feedName(a.feed), feedName(b.feed)));
    return { category, count: list.reduce((n, g) => n + g.items.length, 0), feeds: list };
  });
}

/** Meldungen nach Feed gruppieren (ohne Kategorien): [{ feed, items }], Feeds alphabetisch. */
export const groupByFeed = (items, feeds) => groupItems(items, feeds).flatMap((c) => c.feeds).sort((a, b) => byName(feedName(a.feed), feedName(b.feed)));

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** Eine Meldung als Listenpunkt: fetter Titel mit Link, Uhrzeit, darunter der Kurztext. */
function itemLine(item, settings) {
  const title = mdEscape(item.title);
  const linked = item.link ? `**[${title}](${mdUrl(item.link)})**` : `**${title}**`;
  const line = `- ${linked} · ${timeOf(item.time, settings.timezone)}`;
  const sum = settings.booksExcerpts && item.summary && item.summary !== item.title ? item.summary : '';
  return sum ? `${line}  \n  ${mdEscape(sum)}` : line;
}

/** Eine Meldung mit Volltext als eigener Abschnitt. */
function itemSection(item, settings, level) {
  const title = mdEscape(item.title);
  const head = `${'#'.repeat(level)} ${item.link ? `[${title}](${mdUrl(item.link)})` : title}`;
  return [head, '', `*${timeOf(item.time, settings.timezone)} Uhr*`, '', fulltextMarkdown(item.content, item.link)].join('\n');
}

/**
 * Meldungen eines Feeds: erst die Liste der Meldungen ohne Volltext, danach je Meldung mit Volltext ein Abschnitt
 * (so verschmilzt keine Liste aus einem Volltext mit der Liste der Meldungen).
 */
function feedBlock(feed, items, settings, level) {
  const full = feed.fulltext ? items.filter((i) => i.content) : [];
  const list = items.filter((i) => !full.includes(i)).map((i) => itemLine(i, settings));
  // Mit Kurztexten Leerzeilen zwischen den Punkten – das liest sich luftiger
  const out = list.length ? [list.join(list.some((l) => l.includes('\n')) ? '\n\n' : '\n')] : [];
  for (const item of full) out.push(itemSection(item, settings, level + 1));
  return out.join('\n\n');
}

/**
 * Markdown der Zusammenfassung eines Tages.
 * Gliederung: ## Kategorie → ### Feed → Meldungen (ohne Kategorien: ## Feed). Feeds mit `inSummary: false` fehlen,
 * Feeds mit `fulltext: true` bringen den Volltext ihrer Meldungen mit (sofern der Feed ihn liefert).
 * `settings`: timezone, booksDaily, booksExcerpts. `appUrl` (optional) wird als source_url eingetragen.
 */
export function summaryMarkdown(day, items, feeds, settings, { appUrl = '' } = {}) {
  const cats = groupItems(items, feeds, { summaryOnly: true });
  const count = cats.reduce((n, c) => n + c.count, 0);
  const feedCount = cats.reduce((n, c) => n + c.feeds.length, 0);
  const front = ['---', `title: ${yamlString(longDay(day))}`, `order: ${Number(day.slice(8))}`];
  if (settings.booksDaily) front.push(`daily: ${day}`);
  front.push('tags:', '  - rss', `meldungen: ${count}`, `feeds: ${feedCount}`);
  if (appUrl) front.push(`source_url: ${yamlString(`${appUrl}/tag/${day}`)}`);
  front.push('---', '');

  const lines = [...front];
  if (!count) {
    lines.push('*An diesem Tag gab es keine Meldungen.*', '');
    return lines.join('\n');
  }
  const named = cats.some((c) => c.category);
  const overview = named ? ` – ${cats.map((c) => `${mdEscape(c.category || 'Weitere')} ${c.count}`).join(' · ')}` : '';
  lines.push(`**${plural(count, 'Meldung', 'Meldungen')}** aus ${plural(feedCount, 'Feed', 'Feeds')}${overview}`, '');
  for (const { category, feeds: list } of cats) {
    if (named) lines.push(`## ${mdEscape(category || 'Weitere')}`, '');
    const level = named ? 3 : 2;
    for (const { feed, items: its } of list) {
      lines.push(`${'#'.repeat(level)} ${mdEscape(feedName(feed))}`, '', feedBlock(feed, its, settings, level), '');
    }
  }
  return lines.join('\n');
}
