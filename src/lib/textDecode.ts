const WIN1252_REVERSE_MAP: Record<number, number> = {
  0x20ac: 0x80,
  0x201a: 0x82,
  0x0192: 0x83,
  0x201e: 0x84,
  0x2026: 0x85,
  0x2020: 0x86,
  0x2021: 0x87,
  0x02c6: 0x88,
  0x2030: 0x89,
  0x0160: 0x8a,
  0x2039: 0x8b,
  0x0152: 0x8c,
  0x017d: 0x8e,
  0x2018: 0x91,
  0x2019: 0x92,
  0x201c: 0x93,
  0x201d: 0x94,
  0x2022: 0x95,
  0x2013: 0x96,
  0x2014: 0x97,
  0x02dc: 0x98,
  0x2122: 0x99,
  0x0161: 0x9a,
  0x203a: 0x9b,
  0x0153: 0x9c,
  0x017e: 0x9e,
  0x0178: 0x9f,
};

const WIN1252_CHAR_MAP: Record<number, string> = {
  0x80: '\u20AC',
  0x82: '\u201A',
  0x83: '\u0192',
  0x84: '\u201E',
  0x85: '\u2026',
  0x86: '\u2020',
  0x87: '\u2021',
  0x88: '\u02C6',
  0x89: '\u2030',
  0x8a: '\u0160',
  0x8b: '\u2039',
  0x8c: '\u0152',
  0x8e: '\u017D',
  0x91: '\u2018',
  0x92: '\u2019',
  0x93: '\u201C',
  0x94: '\u201D',
  0x95: '\u2022',
  0x96: '\u2013',
  0x97: '\u2014',
  0x98: '\u02DC',
  0x99: '\u2122',
  0x9a: '\u0161',
  0x9b: '\u203A',
  0x9c: '\u0153',
  0x9e: '\u017E',
  0x9f: '\u0178',
};

const HTML_NAMED_ENTITIES: Record<string, string> = {
  // Core XML
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",

  // Spaces & invisible formatting
  nbsp: ' ',
  ensp: ' ',
  emsp: ' ',
  thinsp: ' ',
  shy: '',
  zwj: '',
  zwnj: '',
  lrm: '',
  rlm: '',

  // Punctuation & typography
  ndash: '\u2013',
  mdash: '\u2014',
  minus: '\u2212',
  hellip: '\u2026',
  lsquo: '\u2018',
  rsquo: '\u2019',
  sbquo: '\u201A',
  ldquo: '\u201C',
  rdquo: '\u201D',
  bdquo: '\u201E',
  laquo: '\u00AB',
  raquo: '\u00BB',
  lsaquo: '\u2039',
  rsaquo: '\u203A',
  bull: '\u2022',
  middot: '\u00B7',
  deg: '\u00B0',
  sect: '\u00A7',
  para: '\u00B6',
  copy: '\u00A9',
  reg: '\u00AE',
  trade: '\u2122',
  euro: '\u20AC',
  pound: '\u00A3',
  cent: '\u00A2',
  yen: '\u00A5',
  curren: '\u00A4',
  plusmn: '\u00B1',
  times: '\u00D7',
  divide: '\u00F7',
  frac12: '\u00BD',
  frac14: '\u00BC',
  frac34: '\u00BE',
  permil: '\u2030',
  prime: '\u2032',
  Prime: '\u2033',
  iexcl: '\u00A1',
  iquest: '\u00BF',
  dagger: '\u2020',
  Dagger: '\u2021',
  ordf: '\u00AA',
  ordm: '\u00BA',
  micro: '\u00B5',
  sup1: '\u00B9',
  sup2: '\u00B2',
  sup3: '\u00B3',
  rarr: '\u2192',
  larr: '\u2190',
  uarr: '\u2191',
  darr: '\u2193',
  harr: '\u2194',
  crarr: '\u21B5',
  ne: '\u2260',
  le: '\u2264',
  ge: '\u2265',
  approx: '\u2248',
  infin: '\u221E',

  // Hungarian & European accented characters
  aacute: '\u00E1',
  Aacute: '\u00C1',
  eacute: '\u00E9',
  Eacute: '\u00C9',
  iacute: '\u00ED',
  Iacute: '\u00CD',
  oacute: '\u00F3',
  Oacute: '\u00D3',
  ouml: '\u00F6',
  Ouml: '\u00D6',
  otilde: '\u00F5',
  Otilde: '\u00D5',
  odblac: '\u0151',
  Odblac: '\u0150',
  uacute: '\u00FA',
  Uacute: '\u00DA',
  uuml: '\u00FC',
  Uuml: '\u00DC',
  udblac: '\u0171',
  Udblac: '\u0170',

  // Additional Latin-1 / Latin-Extended-A letters
  agrave: '\u00E0',
  Agrave: '\u00C0',
  acirc: '\u00E2',
  Acirc: '\u00C2',
  atilde: '\u00E3',
  Atilde: '\u00C3',
  auml: '\u00E4',
  Auml: '\u00C4',
  aring: '\u00E5',
  Aring: '\u00C5',
  aelig: '\u00E6',
  AElig: '\u00C6',
  ccedil: '\u00E7',
  Ccedil: '\u00C7',
  egrave: '\u00E8',
  Egrave: '\u00C8',
  ecirc: '\u00EA',
  Ecirc: '\u00CA',
  euml: '\u00EB',
  Euml: '\u00CB',
  igrave: '\u00EC',
  Igrave: '\u00CC',
  icirc: '\u00EE',
  Icirc: '\u00CE',
  iuml: '\u00EF',
  Iuml: '\u00CF',
  eth: '\u00F0',
  ETH: '\u00D0',
  ntilde: '\u00F1',
  Ntilde: '\u00D1',
  ograve: '\u00F2',
  Ograve: '\u00D2',
  ocirc: '\u00F4',
  Ocirc: '\u00D4',
  oslash: '\u00F8',
  Oslash: '\u00D8',
  oelig: '\u0153',
  OElig: '\u0152',
  scaron: '\u0161',
  Scaron: '\u0160',
  szlig: '\u00DF',
  thorn: '\u00FE',
  THORN: '\u00DE',
  ugrave: '\u00F9',
  Ugrave: '\u00D9',
  ucirc: '\u00FB',
  Ucirc: '\u00DB',
  yacute: '\u00FD',
  Yacute: '\u00DD',
  yuml: '\u00FF',
  Yuml: '\u0178',
  zcaron: '\u017E',
  Zcaron: '\u017D',
  ccaron: '\u010D',
  Ccaron: '\u010C',
  cacute: '\u0107',
  Cacute: '\u0106',
  rcaron: '\u0159',
  Rcaron: '\u0158',
  lstrok: '\u0142',
  Lstrok: '\u0141',
  nacute: '\u0144',
  Nacute: '\u0143',
  sacute: '\u015B',
  Sacute: '\u015A',
  zacute: '\u017A',
  Zacute: '\u0179',
  zdot: '\u017C',
  Zdot: '\u017B',
};

const MOJIBAKE_RUN_RE =
  /[\u00C2-\u00F4](?:[\u0080-\u00BF]|[\u20AC\u201A\u0192\u201E\u2026\u2020\u2021\u02C6\u2030\u0160\u2039\u0152\u017D\u2018\u2019\u201C\u201D\u2022\u2013\u2014\u02DC\u2122\u0161\u203A\u0153\u017E\u0178])+/g;

const utf8FatalDecoder = new TextDecoder('utf-8', { fatal: true });

export function fixMojibake(text: string): string {
  if (!text) return '';
  let result = text;
  for (let pass = 0; pass < 2; pass++) {
    let changed = false;
    const next = result.replace(MOJIBAKE_RUN_RE, (segment) => {
      const bytes = new Uint8Array(segment.length);
      for (let i = 0; i < segment.length; i++) {
        const code = segment.charCodeAt(i);
        const mapped = code <= 0xff ? code : WIN1252_REVERSE_MAP[code];
        if (mapped === undefined) return segment;
        bytes[i] = mapped;
      }
      try {
        const decoded = utf8FatalDecoder.decode(bytes);
        if (decoded && decoded !== segment) {
          changed = true;
          return decoded;
        }
      } catch {
        // Not valid UTF-8 mojibake sequence; leave untouched
      }
      return segment;
    });
    result = next;
    if (!changed) break;
  }
  return result;
}

function codePointToText(code: number): string | null {
  if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff) return null;
  if (code === 0x00ad || (code >= 0x200b && code <= 0x200d) || code === 0xfeff) return '';
  if (code >= 0x80 && code <= 0x9f) {
    return WIN1252_CHAR_MAP[code] ?? ' ';
  }
  if (code >= 0xd800 && code <= 0xdfff) return null;
  return String.fromCodePoint(code);
}

const ENTITY_RE = /&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z][a-zA-Z0-9]+);/g;

export function decodeHtmlEntities(text: string): string {
  if (!text || !text.includes('&')) return text;
  return text.replace(ENTITY_RE, (full, entity: string) => {
    if (entity.startsWith('#x') || entity.startsWith('#X')) {
      const code = parseInt(entity.slice(2), 16);
      const ch = codePointToText(code);
      return ch !== null ? ch : full;
    }
    if (entity.startsWith('#')) {
      const code = parseInt(entity.slice(1), 10);
      const ch = codePointToText(code);
      return ch !== null ? ch : full;
    }
    if (Object.prototype.hasOwnProperty.call(HTML_NAMED_ENTITIES, entity)) {
      return HTML_NAMED_ENTITIES[entity];
    }
    const lower = entity.toLowerCase();
    if (Object.prototype.hasOwnProperty.call(HTML_NAMED_ENTITIES, lower)) {
      return HTML_NAMED_ENTITIES[lower];
    }
    return full;
  });
}

const ENTITY_TEST_RE = /&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z][a-zA-Z0-9]+);/;
const KNOWN_HTML_TAG_RE =
  /<\/?(?:a|abbr|b|blockquote|br|cite|code|dd|del|div|dl|dt|em|figcaption|figure|font|h[1-6]|hr|i|img|ins|li|mark|ol|p|pre|q|s|small|span|strong|sub|sup|table|tbody|td|th|thead|tr|u|ul)\b[^>]*>/i;
const MOJIBAKE_TEST_RE =
  /[\u00C2-\u00F4](?:[\u0080-\u00BF]|[\u20AC\u201A\u0192\u201E\u2026\u2020\u2021\u02C6\u2030\u0160\u2039\u0152\u017D\u2018\u2019\u201C\u201D\u2022\u2013\u2014\u02DC\u2122\u0161\u203A\u0153\u017E\u0178])+/;

export function hasEncodedTextArtifacts(text: string): boolean {
  if (!text) return false;
  return (
    ENTITY_TEST_RE.test(text) ||
    KNOWN_HTML_TAG_RE.test(text) ||
    MOJIBAKE_TEST_RE.test(text) ||
    /[\u00AD\u200B-\u200D\uFEFF]/.test(text)
  );
}

function applyHtmlToTextPass(text: string, preserveLines: boolean, strictTagsOnly: boolean): string {
  let out = text;
  if (preserveLines) {
    out = out
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h[1-6]|blockquote)>/gi, '\n\n')
      .replace(/<li[^>]*>/gi, '\u2022 ');
  }
  if (strictTagsOnly) {
    out = out.replace(
      /<\/?(?:a|abbr|b|blockquote|br|cite|code|dd|del|div|dl|dt|em|figcaption|figure|font|h[1-6]|hr|i|img|ins|li|mark|ol|p|pre|q|s|small|span|strong|sub|sup|table|tbody|td|th|thead|tr|u|ul)\b[^>]*>/gi,
      ' '
    );
  } else {
    out = out.replace(/<\/?[a-zA-Z!/?][^>]*>/g, ' ');
  }
  return decodeHtmlEntities(out);
}

export function cleanHtmlText(input: unknown, preserveLines = false): string {
  if (!input) return '';
  const raw =
    typeof input === 'string'
      ? input
      : String((input as Record<string, unknown>)['#text'] ?? '');
  if (!raw) return '';

  let cleaned = raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  cleaned = fixMojibake(cleaned);
  cleaned = applyHtmlToTextPass(cleaned, preserveLines, false);

  // Handle escaped HTML / double-encoded entities (e.g. &lt;p&gt; or &amp;aacute;)
  if (KNOWN_HTML_TAG_RE.test(cleaned) || ENTITY_TEST_RE.test(cleaned)) {
    cleaned = applyHtmlToTextPass(cleaned, preserveLines, true);
  }

  cleaned = fixMojibake(cleaned)
    .replace(/[\u00AD\u200B-\u200D\uFEFF]/g, '')
    .replace(/\r\n?/g, '\n');

  if (preserveLines) {
    return cleaned
      .replace(/[ \t]+/g, ' ')
      .replace(/ *\n */g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  return cleaned.replace(/\s+/g, ' ').trim();
}
