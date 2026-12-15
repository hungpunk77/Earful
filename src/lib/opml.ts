import { XMLParser } from 'fast-xml-parser';
import type { PodcastChannel } from '../types/podcast';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function exportSubscriptionsToOpml(channels: PodcastChannel[]): string {
  const dateStr = new Date().toUTCString();
  const outlines = channels
    .map((ch) => {
      const title = escapeXml(ch.title || 'Podcast');
      const xmlUrl = escapeXml(ch.feedUrl);
      const htmlUrl = ch.websiteUrl ? ` htmlUrl="${escapeXml(ch.websiteUrl)}"` : '';
      return `      <outline type="rss" text="${title}" title="${title}" xmlUrl="${xmlUrl}"${htmlUrl} />`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<opml version="2.0">
  <head>
    <title>Earful Podcast Subscriptions</title>
    <dateCreated>${escapeXml(dateStr)}</dateCreated>
  </head>
  <body>
    <outline text="Podcasts" title="Podcasts">
${outlines}
    </outline>
  </body>
</opml>
`;
}

export interface OpmlImportEntry {
  title: string;
  feedUrl: string;
  websiteUrl?: string;
}

export function parseOpmlXml(xmlText: string): OpmlImportEntry[] {
  const cleanXml = xmlText.replace(/^\uFEFF/, '').trim();
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
  });

  const parsed = parser.parse(cleanXml);
  const body = parsed?.opml?.body;
  if (!body) {
    throw new Error('Invalid OPML file: missing <body> element.');
  }

  const entries: OpmlImportEntry[] = [];
  const seen = new Set<string>();

  const walk = (node: unknown) => {
    if (!node) return;
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }
    if (typeof node === 'object') {
      const obj = node as Record<string, unknown>;
      const xmlUrl = obj['@_xmlUrl'] || obj['@_xmlurl'];
      if (typeof xmlUrl === 'string' && xmlUrl.trim().startsWith('http')) {
        const cleanUrl = xmlUrl.trim();
        if (!seen.has(cleanUrl)) {
          seen.add(cleanUrl);
          entries.push({
            title: String(obj['@_title'] || obj['@_text'] || 'Unknown Channel'),
            feedUrl: cleanUrl,
            websiteUrl: typeof obj['@_htmlUrl'] === 'string' ? obj['@_htmlUrl'] : undefined,
          });
        }
      }
      if (obj.outline) {
        walk(obj.outline);
      }
    }
  };

  walk(body.outline);
  return entries;
}
