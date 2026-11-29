// Volltext einer Meldung: HTML aus dem Feed (`content:encoded`, Atom `content`) → einfache Blöcke → sicheres HTML für
// die Leseansicht und Markdown für Books. Ohne Abhängigkeit: ein kleiner Tokenizer, der nur bekannte Auszeichnungen
// übernimmt (Absätze, Überschriften, Listen, Zitate, Code, Bilder, Links, fett, kursiv). Alles andere wird zu Text;
// Skripte, Stile, Formulare und eingebettete Rahmen fallen weg. Links und Bilder nur mit http/https.

import { decodeEntities } from './feeds.js';
import { mdEscape, mdUrl } from './summary.js';

const MAX_CONTENT = 200_000; // wie in src/feeds.js

const SKIP = new Set(['script', 'style', 'noscript', 'iframe', 'object', 'embed', 'svg', 'math', 'form', 'button', 'select', 'textarea', 'template', 'video', 'audio', 'canvas', 'head', 'title']);
const VOID = new Set(['br', 'img', 'hr', 'input', 'meta', 'link', 'source', 'wbr', 'col', 'area', 'base', 'param', 'track']);
const BLOCK = new Set(['p', 'div', 'section', 'article', 'header', 'footer', 'main', 'figure', 'figcaption', 'table', 'thead', 'tbody', 'tr', 'td', 'th', 'dl', 'dt', 'dd', 'details', 'summary', 'center', 'address']);

const httpUrl = (value, base) => {
  try {
    const url = new URL(decodeEntities(String(value ?? '').trim()), base || undefined);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
};

const attr = (raw, name) => {
  const m = raw.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return m ? m.slice(2).find((v) => v !== undefined) ?? '' : '';
};

/**
 * HTML → Blöcke: [{ type: 'p'|'h'|'li'|'pre'|'img'|'hr', parts?, quote, depth, ordered, n, src, alt, text }].
 * `parts`: [{ text, b, i, code, href }]. `base` löst relative Links auf (Adresse der Meldung).
 */
export function parseHtml(html, base = '') {
  const blocks = [];
  let block = null; // aktueller Block mit Text
  const style = { b: 0, i: 0, code: 0, href: [] };
  const lists = []; // [{ ordered, n }]
  let quote = 0;
  let pre = 0;
  let skip = 0;
  let skipTag = '';
  let pending = 'p'; // Art des nächsten Blocks
  let extra = {}; // Angaben für den nächsten Block (Listenpunkt: ordered, n)

  const close = () => {
    if (block) {
      // Leerraum an den Rändern entfernen; leere Blöcke verwerfen
      const parts = block.parts;
      if (block.type !== 'pre') {
        while (parts.length && !parts[0].text.trim()) parts.shift();
        while (parts.length && !parts.at(-1).text.trim()) parts.pop();
        if (parts.length) {
          parts[0].text = parts[0].text.replace(/^\s+/, '');
          parts.at(-1).text = parts.at(-1).text.replace(/\s+$/, '');
        }
      }
      if (parts.some((p) => p.text.trim())) blocks.push(block);
    }
    block = null;
  };
  const start = (type, more = {}) => {
    close();
    pending = type;
    extra = more;
  };
  const text = (value, raw = false) => {
    if (!value) return;
    let t = raw ? value : decodeEntities(value);
    if (!pre && !raw) t = t.replace(/[^\S\u2028]+/g, ' ').replace(/\u2028/g, ' ');
    if (!block) {
      if (!pre && !t.trim()) return;
      block = { type: pre ? 'pre' : pending, quote, depth: Math.max(0, lists.length - 1), parts: [], ...extra };
      extra = {};
      if (!pre && pending !== 'li') pending = 'p';
    }
    const last = block.parts.at(-1);
    const fmt = { b: style.b > 0, i: style.i > 0, code: style.code > 0, href: style.href.at(-1) ?? '' };
    if (!pre && /[ \u2028]$/.test(last?.text ?? '') && t.startsWith(' ')) t = t.slice(1);
    if (last && last.b === fmt.b && last.i === fmt.i && last.code === fmt.code && last.href === fmt.href) last.text += t;
    else block.parts.push({ text: t, ...fmt });
  };

  const re = /<!--[\s\S]*?-->|<!\[CDATA\[([\s\S]*?)\]\]>|<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|([^<]+|<)/g;
  for (const m of String(html ?? '').slice(0, MAX_CONTENT).matchAll(re)) {
    const [, cdata, slash, rawName, rawAttrs, chunk] = m;
    if (cdata !== undefined) {
      if (!skip) text(cdata);
      continue;
    }
    if (chunk !== undefined) {
      if (!skip) text(chunk);
      continue;
    }
    if (!rawName) continue; // Kommentar
    const name = rawName.toLowerCase();
    const closing = slash === '/';
    if (skip) {
      if (name === skipTag) skip += closing ? -1 : rawAttrs.trim().endsWith('/') ? 0 : 1;
      continue;
    }
    if (SKIP.has(name)) {
      if (!closing && !rawAttrs.trim().endsWith('/')) {
        skip = 1;
        skipTag = name;
      }
      continue;
    }
    if (closing) {
      if (name === 'b' || name === 'strong') style.b = Math.max(0, style.b - 1);
      else if (name === 'i' || name === 'em' || name === 'cite') style.i = Math.max(0, style.i - 1);
      else if (name === 'code' && !pre) style.code = Math.max(0, style.code - 1);
      else if (name === 'a') style.href.pop();
      else if (name === 'ul' || name === 'ol') {
        lists.pop();
        start('p');
      } else if (name === 'blockquote') {
        close();
        quote = Math.max(0, quote - 1);
        pending = 'p';
      } else if (name === 'pre') {
        close();
        pre = Math.max(0, pre - 1);
        pending = 'p';
      } else if (/^h[1-6]$/.test(name) || name === 'li' || BLOCK.has(name)) start('p');
      continue;
    }
    if (name === 'br') {
      if (block) text(pre ? '\n' : '\u2028', true); // Zeilenumbruch im Absatz
    } else if (name === 'hr') {
      close();
      blocks.push({ type: 'hr', quote, depth: 0 });
    } else if (name === 'img') {
      const src = httpUrl(attr(rawAttrs, 'src'), base);
      if (src) {
        close();
        blocks.push({ type: 'img', src, alt: decodeEntities(attr(rawAttrs, 'alt')).replace(/\s+/g, ' ').trim(), quote, depth: 0 });
      }
    } else if (name === 'b' || name === 'strong') style.b += 1;
    else if (name === 'i' || name === 'em' || name === 'cite') style.i += 1;
    else if (name === 'code' && !pre) style.code += 1;
    else if (name === 'a') style.href.push(httpUrl(attr(rawAttrs, 'href'), base));
    else if (name === 'ul' || name === 'ol') {
      close();
      lists.push({ ordered: name === 'ol', n: 0 });
    } else if (name === 'li') {
      const list = lists.at(-1) ?? { ordered: false, n: 0 };
      list.n += 1;
      start('li', { ordered: list.ordered, n: list.n });
    } else if (name === 'blockquote') {
      close();
      quote += 1;
      pending = 'p';
    } else if (name === 'pre') {
      close();
      pre += 1;
    } else if (/^h[1-6]$/.test(name)) start('h');
    else if (BLOCK.has(name)) start('p');
    if (VOID.has(name)) continue;
  }
  close();
  return blocks;
}

/** Klartext eines Blocks (für Längenprüfungen). */
export const blocksText = (blocks) => blocks.map((b) => (b.parts ?? []).map((p) => p.text).join('') || b.alt || '').join(' ').replace(/\s+/g, ' ').trim();

// ------------------------------------------------------------------ HTML

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function inlineHtml(parts) {
  return parts
    .map((p) => {
      let out = esc(p.text).replace(/\u2028/g, '<br>');
      if (p.code) out = `<code>${out}</code>`;
      if (p.i) out = `<em>${out}</em>`;
      if (p.b) out = `<strong>${out}</strong>`;
      if (p.href) out = `<a href="${esc(p.href)}" target="_blank" rel="noopener noreferrer">${out}</a>`;
      return out;
    })
    .join('');
}

/** Blöcke → sicheres HTML. Bilder werden zu Links (die Content-Security-Policy lädt keine fremden Bilder). */
export function blocksToHtml(blocks) {
  const out = [];
  const lists = []; // offene Listen: [{ tag, li }] – li: ein Listenpunkt ist noch offen (für Unterlisten)
  let quote = 0;
  const popList = () => {
    const top = lists.pop();
    out.push(`${top.li ? '</li>' : ''}</${top.tag}>`);
  };
  for (const b of blocks) {
    if (b.type !== 'li' || b.quote !== quote) while (lists.length) popList();
    while (quote < b.quote) {
      out.push('<blockquote>');
      quote += 1;
    }
    while (quote > b.quote) {
      out.push('</blockquote>');
      quote -= 1;
    }
    if (b.type === 'li') {
      const tag = b.ordered ? 'ol' : 'ul';
      while (lists.length > b.depth + 1) popList();
      if (lists.length === b.depth + 1 && lists.at(-1).tag !== tag) popList();
      if (lists.length === b.depth + 1 && lists.at(-1).li) out.push('</li>');
      while (lists.length < b.depth + 1) {
        lists.push({ tag, li: false });
        out.push(`<${tag}>`);
      }
      out.push(`<li>${inlineHtml(b.parts)}`);
      lists.at(-1).li = true;
    } else if (b.type === 'h') out.push(`<h3>${inlineHtml(b.parts)}</h3>`);
    else if (b.type === 'pre') out.push(`<pre>${esc(b.parts.map((p) => p.text).join(''))}</pre>`);
    else if (b.type === 'hr') out.push('<hr>');
    else if (b.type === 'img') out.push(`<p class="ft-img"><a href="${esc(b.src)}" target="_blank" rel="noopener noreferrer">Bild${b.alt ? `: ${esc(b.alt)}` : ''}</a></p>`);
    else out.push(`<p>${inlineHtml(b.parts)}</p>`);
  }
  while (lists.length) popList();
  while (quote-- > 0) out.push('</blockquote>');
  return out.join('\n');
}

// ------------------------------------------------------------------ Markdown

/** Inline-Teile → Markdown; Leerzeichen am Rand bleiben außerhalb von ** und _. */
function inlineMd(parts) {
  return parts
    .map((p) => {
      const lead = p.text.match(/^\s*/)[0];
      const trail = p.text.slice(lead.length).match(/\s*$/)[0];
      const core = p.text.trim();
      if (!core) return p.text.replace(/\u2028/g, '  \n');
      let out = p.code ? `\`${core.replace(/`/g, "'")}\`` : mdEscape(core).replace(/\u2028/g, '  \n');
      if (p.i) out = `*${out}*`;
      if (p.b) out = `**${out}**`;
      if (p.href) out = `[${out}](${mdUrl(p.href)})`;
      return `${lead}${out}${trail}`.replace(/\u2028/g, '  \n');
    })
    .join('')
    .replace(/\*\*\*\*/g, '');
}

/** Blöcke → Markdown (Überschriften werden fett, damit sie die Gliederung der Seite nicht stören). */
export function blocksToMarkdown(blocks) {
  const chunks = [];
  let prev = null;
  for (const b of blocks) {
    let md;
    if (b.type === 'li') md = `${'  '.repeat(b.depth)}${b.ordered ? `${b.n}.` : '-'} ${inlineMd(b.parts).replace(/\n/g, `\n${'  '.repeat(b.depth + 1)}`)}`;
    else if (b.type === 'h') md = `**${inlineMd(b.parts).replace(/\*\*/g, '')}**`;
    else if (b.type === 'pre') md = `\`\`\`\n${b.parts.map((p) => p.text).join('').replace(/^\n+|\s+$/g, '').replace(/```/g, "'''")}\n\`\`\``;
    else if (b.type === 'hr') md = '***';
    else if (b.type === 'img') md = `![${mdEscape(b.alt)}](${mdUrl(b.src)})`;
    else md = inlineMd(b.parts);
    if (b.quote) md = md.split('\n').map((line) => `${'> '.repeat(b.quote)}${line}`.trimEnd()).join('\n');
    // Listenpunkte derselben Liste ohne Leerzeile, sonst Absätze mit Leerzeile
    const tight = prev && prev.type === 'li' && b.type === 'li' && prev.quote === b.quote;
    if (chunks.length) chunks.push(tight ? '\n' : b.quote && prev?.quote === b.quote ? `\n${'>'.repeat(b.quote)}\n` : '\n\n');
    chunks.push(md);
    prev = b;
  }
  return chunks.join('');
}

export const fulltextHtml = (html, base) => blocksToHtml(parseHtml(html, base));
export const fulltextMarkdown = (html, base) => blocksToMarkdown(parseHtml(html, base));
