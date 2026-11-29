import { test } from 'node:test';
import assert from 'node:assert/strict';
import { summaryMarkdown, summaryPath, mdEscape, mdUrl, groupItems } from '../src/summary.js';
import { parseHtml, blocksToMarkdown, blocksToHtml } from '../src/fulltext.js';
import { checkBooksPath, DEFAULT_SETTINGS } from '../src/store.js';

const feeds = [
  { id: 'b', title: 'Zeitung' },
  { id: 'a', title: 'blog' },
];
const at = (iso) => Date.parse(iso);
const items = [
  { feed: 'b', title: 'Wahl: #1 [Ergebnis] $5', link: 'https://z.example/a b(1)', summary: '- Kein Listenpunkt', time: at('2026-11-20T07:00:00Z'), day: '2026-11-20' },
  { feed: 'a', title: 'Eintrag', link: '', summary: '', time: at('2026-11-20T09:30:00Z'), day: '2026-11-20' },
  { feed: 'x', title: 'Feed entfernt', link: '', summary: '', time: at('2026-11-20T09:30:00Z'), day: '2026-11-20' },
];
const settings = { timezone: 'Europe/Berlin', booksDaily: true, booksExcerpts: true };

test('Markdown der Tageszusammenfassung', () => {
  const md = summaryMarkdown('2026-11-20', items, feeds, settings, { appUrl: 'http://nas:3001' });
  assert.equal(md, `---
title: "Freitag, 20. November 2026"
order: 20
daily: 2026-11-20
tags:
  - rss
meldungen: 2
feeds: 2
source_url: "http://nas:3001/tag/2026-11-20"
---

**2 Meldungen** aus 2 Feeds

## blog

- **Eintrag** · 10:30

## Zeitung

- **[Wahl: \\#1 \\[Ergebnis\\] \\$5](https://z.example/a%20b%281%29)** · 08:00  
  \\- Kein Listenpunkt
`);
});

test('ohne Tagebuch und Kurztexte; leerer Tag', () => {
  const md = summaryMarkdown('2026-11-20', items, feeds, { ...settings, booksDaily: false, booksExcerpts: false });
  assert.doesNotMatch(md, /daily:|Listenpunkt/);
  assert.match(md, /^order: 20$/m, 'order sortiert die Tage im Monatskapitel, auch ohne Tagebuch');
  assert.match(summaryMarkdown('2026-11-03', [], feeds, settings), /^order: 3$/m);
  const empty = summaryMarkdown('2026-11-21', [], feeds, settings);
  assert.match(empty, /^meldungen: 0$/m);
  assert.match(empty, /keine Meldungen/);
});

test('Escaping und Pfade', () => {
  assert.equal(mdEscape('a_b *c* ==d== %%e%% <f>'), 'a\\_b \\*c\\* =\\=d=\\= %\\%e%\\% \\<f\\>');
  assert.equal(mdUrl('https://x/a (b)'), 'https://x/a%20%28b%29');
  assert.equal(summaryPath('{jahr}/{monat}/{datum} RSS.md', '2026-11-20'), '2026/11/2026-11-20 RSS.md');
  assert.equal(summaryPath(DEFAULT_SETTINGS.booksPath, '2026-03-05'), '2026/03 März/2026-03-05 Tageszusammenfassung.md');
  assert.equal(checkBooksPath('/{jahr}/{datum}.md'), '{jahr}/{datum}.md');
  for (const bad of ['', 'a.txt', 'fest.md', '../{datum}.md', '.x/{datum}.md', 'a//{datum}.md']) assert.throws(() => checkBooksPath(bad));
});

test('Kategorien, eigene Namen, ohne Zusammenfassung und Volltext', () => {
  const cfeeds = [
    { id: 't', title: 'tagesschau.de – Die Nachrichten der ARD', name: 'tagesschau', category: 'Nachrichten' },
    { id: 'h', title: 'heise online', category: 'Technik', fulltext: true },
    { id: 'k', title: 'Kochblog' },
    { id: 'w', title: 'Werbung', category: 'Technik', inSummary: false },
  ];
  const t = at('2026-11-20T07:00:00Z');
  const list = [
    { feed: 't', title: 'Haushalt', link: 'https://t.example/1', summary: 'Kurz.', time: t },
    { feed: 'h', title: 'Linux', link: 'https://h.example/l', summary: 'Neu', content: '<p>Der <b>ganze</b> Text.</p><ul><li>eins</li></ul>', time: t },
    { feed: 'h', title: 'Kurzmeldung', link: 'https://h.example/k', summary: '', time: t + 60_000 },
    { feed: 'k', title: 'Rezept', link: '', summary: '', time: t },
    { feed: 'w', title: 'Kaufen!', link: '', summary: '', time: t },
  ];
  const md = summaryMarkdown('2026-11-20', list, cfeeds, settings);
  assert.match(md, /^meldungen: 4$/m);
  assert.match(md, /\*\*4 Meldungen\*\* aus 3 Feeds – Nachrichten 1 · Technik 2 · Weitere 1/);
  assert.ok(md.indexOf('## Nachrichten') < md.indexOf('## Technik') && md.indexOf('## Technik') < md.indexOf('## Weitere'));
  assert.match(md, /### tagesschau\n/);
  assert.doesNotMatch(md, /Kaufen|Werbung/);
  // Volltext-Feed: erst die Liste, dann je Meldung mit Volltext ein Abschnitt
  assert.match(md, /### heise online\n\n- \*\*\[Kurzmeldung\]\(https:\/\/h.example\/k\)\*\* · 08:01\n\n#### \[Linux\]\(https:\/\/h.example\/l\)\n\n\*08:00 Uhr\*\n\nDer \*\*ganze\*\* Text\.\n\n- eins\n/);
  const cats = groupItems(list, cfeeds);
  assert.deepEqual(cats.map((c) => [c.category, c.count]), [['Nachrichten', 1], ['Technik', 3], ['', 1]]);
});

test('Volltext: HTML → Blöcke → Markdown und sicheres HTML', () => {
  const html = `<p>Der <strong>Rat</strong> hat <a href="/x">hier</a> #tag [[link]] beschlossen.</p><h2>Punkte</h2>
    <ol><li>eins<ul><li>tiefer</li></ul></li><li>zwei</li></ol><blockquote><p>Zitat</p></blockquote>
    <p>Zeile 1<br>Zeile 2</p><script>alert(1)</script><iframe src="x">y</iframe><img src="javascript:x"><img src="/bild.jpg" alt="Foto">
    <a href="javascript:alert(1)">böse</a><pre>a  b\n c</pre><p onclick="x()">Ende &amp; aus</p>`;
  const blocks = parseHtml(html, 'https://e.example/artikel');
  const md = blocksToMarkdown(blocks);
  assert.equal(md, [
    'Der **Rat** hat [hier](https://e.example/x) \\#tag \\[\\[link\\]\\] beschlossen.',
    '',
    '**Punkte**',
    '',
    '1. eins\n  - tiefer\n2. zwei',
    '',
    '> Zitat',
    '',
    'Zeile 1  \nZeile 2',
    '',
    '![Foto](https://e.example/bild.jpg)',
    '',
    'böse',
    '',
    '```\na  b\n c\n```',
    '',
    'Ende & aus',
  ].join('\n'));
  const out = blocksToHtml(blocks);
  assert.doesNotMatch(out, /script|alert|iframe|onclick|javascript/);
  assert.match(out, /<a href="https:\/\/e.example\/x" target="_blank" rel="noopener noreferrer">hier<\/a>/);
  assert.match(out, /Zeile 1<br>Zeile 2/);
  assert.match(out, /<ol>\n<li>eins\n<ul>\n<li>tiefer\n<\/li><\/ul>\n<\/li>\n<li>zwei\n<\/li><\/ol>/);
  assert.match(out, /Bild: Foto/);
  assert.match(out, /Ende &amp; aus/);
});
