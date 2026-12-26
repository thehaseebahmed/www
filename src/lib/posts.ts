import saved from '../data/posts.json';
import { links } from '../data/site';

export interface Post {
  title: string;
  text: string;
  url: string;
  date: string;
}

const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

const decode = (s: string) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&(amp|lt|gt|quot|apos);/g, (_, n) => entities[n]);

export function parseFeed(xml: string): Post[] {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].flatMap(([, item]) => {
    const field = (tag: string) => {
      const raw = item.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`))?.[1]?.trim() ?? '';
      const cdata = raw.match(/^<!\[CDATA\[([\s\S]*)\]\]>$/);
      return decode(cdata ? cdata[1] : raw).trim();
    };
    const date = new Date(field('pubDate'));
    const url = field('link');
    if (!field('title') || !url.startsWith('https://') || isNaN(date.getTime())) return [];
    return [{ title: field('title'), text: field('description'), url, date: date.toISOString().slice(0, 10) }];
  });
}

/** Reads the Substack feed at build time. Falls back to the saved copy when Substack refuses. */
export async function getPosts(limit = 8): Promise<Post[]> {
  try {
    const res = await fetch(links.rss, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const posts = parseFeed(await res.text());
    if (!posts.length) throw new Error('no posts in feed');
    return posts.slice(0, limit);
  } catch (err) {
    console.warn(`[posts] using src/data/posts.json: ${err}`);
    return saved.slice(0, limit);
  }
}
