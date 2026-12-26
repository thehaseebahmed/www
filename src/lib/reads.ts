// Reading list from Hardcover, fetched at build time when HARDCOVER_TOKEN is set.
// Falls back to src/data/books.json, saved from Hardcover on 26 December 2026.

import saved from '../data/books.json';

const USER_ID = 59532;
const FINISHED = 8;

const FIELDS = `book { title slug contributions { contribution author { name } } }`;

const QUERY = `query Reads {
  reading: user_books(
    where: { user_id: { _eq: ${USER_ID} }, status_id: { _eq: 2 } }
    order_by: { first_started_reading_date: desc_nulls_last } limit: 1
  ) { ${FIELDS} }
  done: user_books(
    where: { user_id: { _eq: ${USER_ID} }, status_id: { _eq: 3 } }
    order_by: { last_read_date: desc_nulls_last } limit: ${FINISHED}
  ) { ${FIELDS} }
}`;

interface UserBook {
  book: {
    title: string;
    slug?: string;
    contributions?: { contribution?: string | null; author?: { name?: string } }[];
  };
}

export interface Book {
  title: string;
  author: string;
  href?: string;
  reading: boolean;
}

const toBook = ({ book }: UserBook, reading: boolean): Book => {
  // Translators and narrators have a `contribution`; the author's is empty.
  const people = book.contributions ?? [];
  const authors = people.filter((c) => !c.contribution);
  const names = (authors.length ? authors : people).flatMap((c) => c.author?.name ?? []);
  return {
    title: book.title.split(':')[0].trim(),
    author: [...new Set(names)].join(' and '),
    href: book.slug ? `https://hardcover.app/books/${book.slug}` : undefined,
    reading,
  };
};

/** The book being read, then the ones finished last. */
export async function getBooks(): Promise<Book[]> {
  const token = process.env.HARDCOVER_TOKEN?.trim().replace(/^Bearer\s+/i, '');
  if (!token) return saved;
  try {
    const res = await fetch('https://api.hardcover.app/v1/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ query: QUERY }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const { data, errors } = await res.json();
    if (errors?.length) throw new Error(errors[0].message);
    const books = [
      ...(data.reading as UserBook[]).map((b) => toBook(b, true)),
      ...(data.done as UserBook[]).map((b) => toBook(b, false)),
    ];
    if (!books.length) throw new Error('no books');
    return books;
  } catch (err) {
    console.warn(`[reads] using src/data/books.json: ${err}`);
    return saved;
  }
}
