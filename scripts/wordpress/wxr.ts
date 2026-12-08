import { XMLParser } from 'fast-xml-parser';

/** The parts of a WordPress export (WXR) item the importer uses. */
export type WxrItem = {
  id: string;
  type: string;
  status: string;
  title: string;
  slug: string;
  link: string;
  date: string;
  content: string;
  excerpt: string;
  attachmentUrl: string;
  meta: Record<string, string>;
};

type RawItem = Record<string, unknown>;

export function parseWxr(xml: string): WxrItem[] {
  const parser = new XMLParser({
    ignoreAttributes: true,
    parseTagValue: false, // keep slugs like "2024" and IDs as strings
    trimValues: false,
    isArray: (name) => name === 'item' || name === 'wp:postmeta',
  });
  const document = parser.parse(xml) as { rss?: { channel?: { item?: RawItem[] } } };
  return (document.rss?.channel?.item ?? []).map(toItem);
}

function toItem(raw: RawItem): WxrItem {
  const text = (key: string) => {
    const value = raw[key];
    return typeof value === 'string' ? value : value == null ? '' : String(value);
  };
  const meta: Record<string, string> = {};
  for (const entry of (raw['wp:postmeta'] as RawItem[] | undefined) ?? []) {
    const key = entry['wp:meta_key'];
    if (typeof key === 'string') meta[key] = String(entry['wp:meta_value'] ?? '');
  }

  return {
    id: text('wp:post_id'),
    type: text('wp:post_type'),
    status: text('wp:status'),
    title: text('title').trim(),
    slug: text('wp:post_name').trim(),
    link: text('link').trim(),
    date: text('wp:post_date').trim(),
    content: text('content:encoded'),
    excerpt: text('excerpt:encoded').trim(),
    attachmentUrl: text('wp:attachment_url').trim(),
    meta,
  };
}
