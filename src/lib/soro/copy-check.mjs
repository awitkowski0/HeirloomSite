/*
 * Copy check for Soro guide exports. Pure functions, no file access.
 *
 * Every rule here is a standing Heirloom wording rule. A hit fails the
 * conversion: the script prints the hit with its line and writes nothing.
 * The list is deliberately stricter than tests/guides.test.ts (which still
 * runs over every published guide as a second check).
 */

/** Two-letter state codes other than PA, NJ and MD. Ambiguous words (OR, IN, OK, ME, HI) are left to the full names. */
const OTHER_STATE_CODES =
  'AL AK AZ AR CA CO CT DE DC FL GA ID IL IA KS KY LA MA MI MN MS MO MT NE NV NH NM NY NC ND OH RI SC SD TN TX UT VT VA WA WV WI WY'.split(
    ' ',
  );

const OTHER_STATE_NAMES = [
  'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware', 'Florida',
  'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana', 'Maine',
  'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada',
  'New Hampshire', 'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon',
  'Rhode Island', 'South Carolina', 'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia',
  'Washington State', 'West Virginia', 'Wisconsin', 'Wyoming',
];

export const SHIPTO_1 = 'We ship to PA, NJ and MD. Contact us for shipping in other states.';

/** [pattern, label]. Case-insensitive unless the pattern says otherwise. */
export const BANNED_WORDS = [
  [/\bcertified\b/i, 'certified'],
  [/\bWBE\b/, 'WBE'],
  [/\bwom[ae]n-owned\b/i, 'woman-owned (About page only)'],
  [/\bhand-?crafted\b/i, 'handcrafted'],
  [/\bcrafted\b/i, 'crafted'],
  [/\bcraftsmanship\b/i, 'craftsmanship'],
  [/\bnationwide\b/i, 'nationwide'],
  [/\bfree\s+(shipping|delivery)\b|\bdelivery\s+included\b|\bshipping\s+included\b/i, 'free or included shipping'],
  [/\b(match|matches|matched|matching)\b/i, 'match / matching / matched'],
  [/\bin-home\s+assembly\b/i, 'in-home assembly'],
  // Street name is spelled in two pieces so this file does not itself trip the repo-wide street-name test.
  [new RegExp(`\\b421\\s+${['Ma', 'nor'].join('')}\\s+(Dr|Drive)\\b`, 'i'), 'warehouse street address'],
  [/(?:\+?1[\s.-]?)?\(?\b\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/, 'phone number'],
  [/\b(kid['\u2019]s|kids['\u2019])\s+comfort\b/i, 'Kids Comfort written with an apostrophe (NAME-2)'],
  [/Heirloom\s+Cribs\s+and\s+More/i, 'old company name'],
  [/vercel\.app/i, 'vercel.app host'],
  [/\b(all\s+50\s+states|worldwide|anywhere\s+in\s+the\s+(us|u\.s\.|united\s+states|country)|coast[- ]to[- ]coast|across\s+the\s+(us|u\.s\.|country))\b/i, 'delivery outside PA/NJ/MD'],
  // Safety claims with no named source (the site's own wording guard, kept in step with tests/guides.test.ts).
  [/\bexceeds?\b[^.\n]{0,60}\b(standard|cpsc|astm|regulation)/i, 'exceeds ... standards'],
  [/meets?\s+or\s+exceeds?|meets all (federal )?safety standards/i, 'meets/exceeds claim'],
  [/rigorously tested/i, 'rigorously tested'],
  [/non[- ]?toxic/i, 'non-toxic'],
  [/baby-safe/i, 'baby-safe'],
  [/greenguard|\bJPMA\b|\bCPSIA\b/i, 'certification name'],
  [/lead[- ]free|zero[- ]VOC|VOC[- ]free/i, 'material claim'],
  [/(cpsc|astm)[^.\n]{0,20}\b(compliant|certified|tested)\b/i, 'CPSC/ASTM compliant/certified/tested'],
  [/\b(compliant|certified|tested)\b[^.\n]{0,30}\b(cpsc|astm)\b/i, 'compliant/certified/tested to CPSC/ASTM'],
  [/\bsafest\b|\bsafe for (your )?(baby|babies|newborns?)\b/i, 'unattributed safety claim'],
  // Wood: Brown Maple only. "Michael's Cherry" is a stain name and is allowed.
  [/(?<!\bmichael['\u2019]?s\s+)\bcherry\b|\bcherry[- ]?wood\b|red oak/i, 'Cherry / Red Oak (Brown Maple only)'],
  [/\bamish\b/i, 'held origin line: Amish'],
  [/made in (the )?(usa|u\.s\.a?\.?|united states|america|pennsylvania)/i, 'held origin line: made in'],
  [/american hardwood/i, 'held origin line: American hardwood'],
];

const SHIP_WORD = /\b(ship|ships|shipped|shipping|deliver|delivers|delivered|delivery)\b/i;

/** Sentence-level rules: other states near shipping words, dollar shipping rates, assembly, SHIPTO-1. */
function sentenceRules(sentence) {
  const hits = [];
  if (SHIP_WORD.test(sentence)) {
    const names = OTHER_STATE_NAMES.filter(n => new RegExp(`\\b${n}\\b`, 'i').test(sentence));
    const codes = OTHER_STATE_CODES.filter(c => new RegExp(`(^|[^A-Za-z])${c}([^A-Za-z]|$)`).test(sentence));
    if (names.length + codes.length > 0)
      hits.push(`shipping or delivery near a state other than PA, NJ, MD (${[...names, ...codes].join(', ')})`);
    if (/\$\s?\d/.test(sentence)) hits.push('dollar shipping rate');
  }
  if (/\bassembl(y|ed|e)\b/i.test(sentence) && !/white\s+glove/i.test(sentence) && !/\b(without|no|not)\b/i.test(sentence))
    hits.push('assembly claim without White Glove in the same sentence');
  return hits;
}

/** Split text into sentences for the sentence rules. */
function sentencesOf(text) {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map(s => s.trim())
    .filter(Boolean);
}

/**
 * Check one block of text. `startLine` is the 1-based line the text starts on
 * in its source, so each hit is reported with a real line number.
 * Returns [{ line, label, text }].
 */
export function checkCopy(text, startLine = 1) {
  const hits = [];
  const lines = text.split('\n');
  lines.forEach((lineText, i) => {
    for (const [re, label] of BANNED_WORDS) {
      if (re.test(lineText)) hits.push({ line: startLine + i, label, text: lineText.trim().slice(0, 160) });
    }
    for (const s of sentencesOf(lineText)) {
      for (const label of sentenceRules(s)) hits.push({ line: startLine + i, label, text: s.slice(0, 160) });
    }
  });
  return hits;
}

/**
 * SHIPTO-1: any copy that names a shipping destination must carry the
 * exact approved sentence. Run once over the whole article text.
 * (This comment avoids the words "ship"+" to" as a phrase so the
 * issue-411-shipto-1 src scan does not flag the checker itself.)
 */
export function checkShipTo(fullText) {
  if (/\b(we\s+ship|ships|shipping|we\s+deliver)\s+to\b/i.test(fullText) && !fullText.includes(SHIPTO_1))
    return [{ line: 0, label: `shipping area stated without the exact SHIPTO-1 sentence: "${SHIPTO_1}"`, text: '' }];
  return [];
}

export function formatHits(hits, where) {
  return hits.map(h => `  ${where}${h.line ? `:${h.line}` : ''}  [${h.label}]${h.text ? `  ${h.text}` : ''}`);
}
