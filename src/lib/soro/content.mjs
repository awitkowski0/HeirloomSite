/*
 * Soro article body -> the blocks a /guides page is built from. Pure
 * functions: no network, no storage. Used by src/lib/soro/ingest.ts.
 * Anything the guide format cannot carry is dropped and reported in the
 * `problems` list the caller passes in (the caller shows it as warnings).
 */

/* ------------------------------------------------------------------ text -- */

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '\u2019', lsquo: '\u2018', rdquo: '\u201d', ldquo: '\u201c', ndash: '\u2013', mdash: '\u2014', hellip: '\u2026' };

export function decodeEntities(s) {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, name) => ENTITIES[name.toLowerCase()] ?? m);
}

const collapse = s => s.replace(/\s+/g, ' ').trim();

export function slugify(text) {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['\u2019]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** "2026-12-07T09:00:00-05:00": the given moment in the shop's time zone. */
export function nyIso(date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', timeZoneName: 'longOffset',
    }).formatToParts(date).map(p => [p.type, p.value]),
  );
  const off = (parts.timeZoneName.match(/GMT([+-]\d{2}:\d{2})/) ?? [])[1] ?? '-05:00';
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}${off}`;
}

/* ------------------------------------------------------------ body blocks -- */

/** Clean one link target. Returns { href } or { error }. */
export function cleanHref(raw) {
  let href = decodeEntities(raw).trim();
  if (/vercel\.app/i.test(href)) return { error: `link to a vercel.app host: ${href}` };
  href = href.replace(/^https?:\/\/(www\.)?heirloomcribsandmore\.com(?=\/|$)/i, '') || '/';
  if (!href.startsWith('/') || href.startsWith('//'))
    return { error: `link is not a path on this site: ${href}. Body links must be site paths like /products/cribs (put outside sources in "sources")` };
  if (/[\s()[\]]/.test(href)) return { error: `link has a space or bracket in it: ${href}` };
  return { href };
}

const link = (label, href) => `[${label.replace(/[[\]]/g, '')}](${href})`;

/** Inline Markdown to the guide's plain text with [label](/path) links. Reports problems into `problems`. */
function inlineFromMarkdown(src, problems) {
  let s = src;
  if (/!\[[^\]]*\]\([^)]*\)/.test(s)) problems.push('an image inside the body text was dropped (only real product photos from the site catalogue are used)');
  s = s.replace(/!\[[^\]]*\]\([^)]*\)/g, '');
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, (_, label, raw) => {
    const r = cleanHref(raw);
    if (r.error) {
      problems.push(r.error);
      return label;
    }
    return link(label, r.href);
  });
  s = s.replace(/<\/?[a-z][^>]*>/gi, '');
  s = s.replace(/(\*\*|__)(.+?)\1/g, '$2').replace(/(?<![\w*])\*(?!\s)(.+?)\*(?!\w)/g, '$1').replace(/(?<![\w])_(?!\s)(.+?)_(?!\w)/g, '$1').replace(/`([^`]+)`/g, '$1');
  return collapse(decodeEntities(s));
}

/** Markdown text -> blocks [{ type: 'h2'|'h3'|'p'|'list'|'table', ... }] */
export function markdownToBlocks(md, problems) {
  const lines = md.replace(/\r/g, '').split('\n');
  const blocks = [];
  let i = 0;
  const inline = t => inlineFromMarkdown(t, problems);
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === '') { i++; continue; }
    let m;
    if ((m = line.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/))) {
      const level = m[1].length;
      blocks.push({ type: level === 1 ? 'h1' : level === 2 ? 'h2' : 'h3', text: inline(m[2]) });
      i++;
    } else if (/^\s*([-*+]|\d+[.)])\s+/.test(line)) {
      const ordered = /^\s*\d+[.)]\s+/.test(line);
      const items = [];
      while (i < lines.length && /^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) {
        let t = lines[i].replace(/^\s*([-*+]|\d+[.)])\s+/, '');
        i++;
        while (i < lines.length && lines[i].trim() !== '' && /^\s{2,}\S/.test(lines[i]) && !/^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) t += ' ' + lines[i++].trim();
        items.push(inline(t));
      }
      blocks.push({ type: 'list', ordered, items });
    } else if (line.trim().startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        const cells = lines[i].trim().replace(/^\||\|$/g, '').split('|').map(c => inline(c));
        if (!cells.every(c => /^:?-{2,}:?$/.test(c))) rows.push(cells);
        i++;
      }
      blocks.push({ type: 'table', head: rows[0] ?? [], rows: rows.slice(1) });
    } else if (/^>\s?/.test(line)) {
      const buf = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ''));
      blocks.push({ type: 'p', text: inline(buf.join(' ')) });
    } else {
      const buf = [];
      while (i < lines.length && lines[i].trim() !== '' && !/^(#{1,6}\s|\s*([-*+]|\d+[.)])\s+|\||>)/.test(lines[i])) buf.push(lines[i++].trim());
      blocks.push({ type: 'p', text: inline(buf.join(' ')) });
    }
  }
  return blocks.filter(b => b.type !== 'p' || b.text !== '');
}

const BLOCK_TAGS = new Set(['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'td', 'th', 'caption', 'blockquote']);
const KEEP_TAGS = new Set(['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption', 'a', 'strong', 'b', 'em', 'i', 'br', 'blockquote', 'div', 'section', 'article', 'span', 'body', 'html', 'main']);
const DROP_WITH_CONTENT = new Set(['script', 'style', 'iframe', 'object', 'embed', 'noscript', 'template', 'svg', 'head']);

/** HTML text -> the same blocks. Scripts, styles, event handlers and unknown tags are dropped. */
export function htmlToBlocks(html, problems) {
  const blocks = [];
  const tokens = [...html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(\/?)([a-zA-Z][a-zA-Z0-9]*)([^>]*)>|([^<]+)/g)];
  let skipDepth = 0;
  let skipTag = null;
  let buf = '';
  let cur = null; // the block being read: 'h2' | 'h3' | 'p' | 'li' | 'cell' | 'caption'
  let list = null;
  let table = null;
  let row = null;
  const links = []; // open <a>: { href, start }
  const flush = () => {
    const text = collapse(decodeEntities(buf));
    buf = '';
    return text;
  };
  const closeCur = () => {
    if (!cur) return;
    const text = flush();
    if (cur === 'li' && list) list.items.push(text);
    else if (cur === 'cell' && row) row.push(text);
    else if (cur === 'caption' && table) table.caption = text;
    else if (cur !== 'li' && cur !== 'cell' && cur !== 'caption' && text) blocks.push({ type: cur, text });
    cur = null;
  };
  for (const t of tokens) {
    const [, slash, tagRaw, attrs, text] = t;
    if (text !== undefined) {
      if (skipDepth === 0) buf += text;
      continue;
    }
    const tag = tagRaw.toLowerCase();
    const closing = slash === '/';
    if (skipDepth > 0) {
      if (tag === skipTag) skipDepth += closing ? -1 : 1;
      continue;
    }
    if (!closing && DROP_WITH_CONTENT.has(tag)) {
      skipDepth = 1;
      skipTag = tag;
      continue;
    }
    if (tag === 'img' || tag === 'picture' || tag === 'figure' || tag === 'video' || tag === 'source') {
      if (tag === 'img') problems.push('an <img> tag inside the body was dropped (only real product photos from the site catalogue are used)');
      continue;
    }
    if (!KEEP_TAGS.has(tag)) continue;
    if (tag === 'br') { buf += ' '; continue; }
    if (tag === 'a') {
      if (!closing) {
        const href = (attrs.match(/\bhref\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/i) ?? []);
        links.push({ href: href[2] ?? href[3] ?? href[4] ?? '', start: buf.length });
      } else {
        const l = links.pop();
        if (l) {
          const label = collapse(decodeEntities(buf.slice(l.start)));
          const r = cleanHref(l.href || '#');
          if (r.error) { problems.push(r.error); buf = buf.slice(0, l.start) + label; }
          else buf = buf.slice(0, l.start) + link(label, r.href);
        }
      }
      continue;
    }
    if (BLOCK_TAGS.has(tag) || tag === 'ul' || tag === 'ol' || tag === 'table' || tag === 'tr') {
      if (/^h[1-6]$/.test(tag) || tag === 'p' || tag === 'blockquote') {
        if (!closing) { closeCur(); cur = tag === 'h1' ? 'h1' : tag === 'h2' ? 'h2' : /^h[3-6]$/.test(tag) ? 'h3' : 'p'; }
        else closeCur();
      } else if (tag === 'ul' || tag === 'ol') {
        if (!closing) { closeCur(); list = { type: 'list', ordered: tag === 'ol', items: [] }; }
        else { closeCur(); if (list) { blocks.push(list); list = null; } }
      } else if (tag === 'li') {
        if (!closing) { closeCur(); cur = 'li'; } else closeCur();
      } else if (tag === 'table') {
        if (!closing) { closeCur(); table = { type: 'table', head: [], rows: [], caption: '' }; }
        else { closeCur(); if (table) { blocks.push(table); table = null; } }
      } else if (tag === 'tr') {
        if (!closing) { closeCur(); row = []; row.isHead = false; }
        else {
          closeCur();
          if (row && table) {
            if (row.isHead && table.head.length === 0) table.head = row;
            else table.rows.push(row);
          }
          row = null;
        }
      } else if (tag === 'td' || tag === 'th') {
        if (!closing) { closeCur(); cur = 'cell'; if (tag === 'th' && row) row.isHead = true; } else closeCur();
      } else if (tag === 'caption') {
        if (!closing) { closeCur(); cur = 'caption'; } else closeCur();
      }
    }
  }
  closeCur();
  const tail = collapse(decodeEntities(buf));
  if (tail) blocks.push({ type: 'p', text: tail });
  // A table whose first row had no <th>: treat its first row as the head.
  for (const b of blocks) if (b.type === 'table' && b.head.length === 0 && b.rows.length > 0) b.head = b.rows.shift();
  for (const b of blocks) if (b.type === 'table') { b.head = [...b.head]; b.rows = b.rows.map(r => [...r]); }
  return blocks;
}

/* ---------------------------------------------------------- guide building -- */

const plain = s => s.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
export { plain, collapse };

/**
 * Blocks -> { intro, sections, faq }.
 * Text before the first h2 is the opening answer; each h2 opens a section;
 * an h3 becomes the lead-in of the paragraph after it. A section titled FAQ
 * is read as FAQ items. Extra lists or tables inside one section are turned
 * into plain paragraphs (reported in `problems`), nothing is invented.
 */
/**
 * @typedef {{ h2: string, paragraphs: string[], list?: { ordered: boolean, items: string[] }, table?: { caption: string, head: string[], rows: string[][] } }} Section
 * @param {any[]} blocks
 * @param {string[]} problems
 * @returns {{ intro: string[], sections: Section[], faq: { q: string, a: string }[] }}
 */
export function blocksToStructure(blocks, problems) {
  const intro = [];
  const sections = [];
  const faq = [];
  let cur = null;
  let inFaq = false;
  let pendingLead = null;
  let faqQ = null;
  for (const b of blocks) {
    if (b.type === 'h1') continue;
    if (b.type === 'h2') {
      if (/^(faq|faqs|frequently asked questions|common questions)\b/i.test(b.text)) { inFaq = true; cur = null; continue; }
      inFaq = false;
      cur = { h2: b.text, paragraphs: [] };
      sections.push(cur);
      pendingLead = null;
      continue;
    }
    if (inFaq) {
      if (b.type === 'h3') faqQ = b.text;
      else if (b.type === 'p' && faqQ) { faq.push({ q: faqQ, a: plain(b.text) }); faqQ = null; }
      else problems.push(`something in the FAQ section was not a question heading with an answer paragraph (${b.type}); it was dropped`);
      continue;
    }
    if (!cur) {
      if (b.type === 'p') intro.push(b.text);
      else if (b.type === 'list') b.items.forEach(t => intro.push(t));
      else if (b.type !== 'h3') problems.push(`a ${b.type} before the first h2 heading was dropped`);
      else intro.push(`${b.text.replace(/[.:;]+$/, '')}.`);
      continue;
    }
    if (b.type === 'h3') { pendingLead = b.text.replace(/[.:;?!]+$/, ''); continue; }
    if (b.type === 'p') {
      cur.paragraphs.push(pendingLead ? `${pendingLead}. ${b.text}` : b.text);
      pendingLead = null;
    } else if (b.type === 'list') {
      if (cur.list) { problems.push(`section "${cur.h2}" has more than one list; the extra list became paragraphs`); b.items.forEach(t => cur.paragraphs.push(t)); }
      else cur.list = { ordered: b.ordered, items: b.items };
    } else if (b.type === 'table') {
      if (cur.table) { problems.push(`section "${cur.h2}" has more than one table; the extra table became paragraphs`); b.rows.forEach(r => cur.paragraphs.push(r.join(' - '))); }
      else cur.table = { caption: b.caption || cur.h2.replace(/\?$/, ''), head: b.head, rows: b.rows };
    }
  }
  return { intro, sections, faq };
}

/** Every copy string of a guide with a label, for the copy check. */
/**
 * @param {any} g
 * @returns {[string, string][]}
 */
export function guideCopy(g) {
  /** @type {[string, string][]} */
  const out = [['title', g.title], ['metaTitle', g.metaTitle], ['metaDescription', g.metaDescription]];
  g.answerFirst.forEach((t, i) => out.push([`answerFirst[${i}]`, t]));
  g.sections.forEach((s, si) => {
    out.push([`sections[${si}].h2`, s.h2]);
    s.paragraphs.forEach((t, i) => out.push([`sections[${si}].paragraphs[${i}]`, t]));
    s.list?.items.forEach((t, i) => out.push([`sections[${si}].list[${i}]`, t]));
    if (s.table) [s.table.caption, ...s.table.head, ...s.table.rows.flat()].forEach((t, i) => out.push([`sections[${si}].table[${i}]`, t]));
  });
  g.faq.forEach((f, i) => { out.push([`faq[${i}].q`, f.q]); out.push([`faq[${i}].a`, f.a]); });
  g.related.forEach((r, i) => out.push([`related[${i}].label`, r.label]));
  g.images.forEach((im, i) => { out.push([`images[${i}].alt`, im.alt]); if (im.caption) out.push([`images[${i}].caption`, im.caption]); });
  return out;
}
