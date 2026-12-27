const BASE_URL = 'https://openlibrary.org';
const COVERS_URL = 'https://covers.openlibrary.org';

const SEARCH_FIELDS = [
  'key',
  'title',
  'author_name',
  'first_publish_year',
  'cover_i',
  'isbn',
  'publisher',
  'subject',
  'edition_count',
  'ratings_average',
  'ratings_count',
  'number_of_pages_median',
].join(',');

const CACHE_TTL_MS = 5 * 60 * 1000;
const responseCache = new Map();

export const CATEGORIES = [
  {
    slug: 'fiction',
    label: 'Literary Fiction',
    description: 'Stories that illuminate the human experience',
    color: '#0D7C5F',
  },
  {
    slug: 'science_fiction',
    label: 'Science Fiction',
    description: 'Speculative futures, worlds, and ideas',
    color: '#1D4E89',
  },
  {
    slug: 'fantasy',
    label: 'Fantasy',
    description: 'Myth, magic, and epic worldbuilding',
    color: '#5B3E8C',
  },
  {
    slug: 'mystery',
    label: 'Mystery & Thriller',
    description: 'Gripping puzzles and page-turning suspense',
    color: '#8C3B3B',
  },
  {
    slug: 'biography',
    label: 'Biography',
    description: 'Extraordinary lives told honestly',
    color: '#8A5A2B',
  },
  {
    slug: 'history',
    label: 'History',
    description: 'Events and eras that shaped our world',
    color: '#2F6158',
  },
  {
    slug: 'science',
    label: 'Science & Nature',
    description: 'Discoveries from cosmos to cell',
    color: '#1E6B7B',
  },
  {
    slug: 'psychology',
    label: 'Psychology',
    description: 'How minds think, feel, and decide',
    color: '#3F4F78',
  },
];

function getFromCache(key) {
  const entry = responseCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
    responseCache.delete(key);
    return null;
  }
  return entry.data;
}

function setInCache(key, data) {
  if (responseCache.size > 100) {
    const oldestKey = responseCache.keys().next().value;
    responseCache.delete(oldestKey);
  }
  responseCache.set(key, { data, timestamp: Date.now() });
}

async function fetchJson(url, signal, { useCache = true } = {}) {
  if (useCache) {
    const cached = getFromCache(url);
    if (cached) return cached;
  }

  let response;
  try {
    response = await fetch(url, { signal });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Unable to reach Open Library. Please check your internet connection and try again.');
  }

  if (!response.ok) {
    if (response.status === 404) {
      const err = new Error('The requested book could not be found.');
      err.status = 404;
      throw err;
    }
    if (response.status === 429) {
      throw new Error('Too many requests right now. Please wait a moment and try again.');
    }
    throw new Error(`Open Library responded with an error (${response.status}). Please try again.`);
  }

  const data = await response.json();
  if (useCache) {
    setInCache(url, data);
  }
  return data;
}

export function extractWorkId(keyOrId) {
  if (!keyOrId) return '';
  return String(keyOrId)
    .replace(/^\/works\//, '')
    .replace(/\.json$/, '')
    .trim();
}

export function getCoverUrl(coverId, size = 'M') {
  if (!coverId) return null;
  return `${COVERS_URL}/b/id/${coverId}-${size}.jpg`;
}

export function cleanIsbnInput(input) {
  return String(input || '').replace(/[\s-]/g, '').toUpperCase();
}

export function isIsbnQuery(input) {
  const cleaned = cleanIsbnInput(input);
  return /^(?:\d{9}[\dX]|\d{13})$/.test(cleaned);
}

function normalizeDescription(raw) {
  if (!raw) return '';
  const text = typeof raw === 'string' ? raw : raw.value || '';
  return text
    .replace(/\[\d+\]/g, '')
    .replace(/\r\n/g, '\n')
    .trim();
}

function extractYearFromDate(dateStr) {
  if (!dateStr) return null;
  const match = String(dateStr).match(/\b(1\d{3}|20\d{2})\b/);
  return match ? Number(match[1]) : null;
}

export function normalizeDoc(doc) {
  const id = extractWorkId(doc.key);
  const authors = Array.isArray(doc.author_name)
    ? doc.author_name.filter(Boolean).slice(0, 4)
    : [];
  const isbns = Array.isArray(doc.isbn) ? doc.isbn.filter(Boolean) : [];
  const preferredIsbn =
    isbns.find((code) => cleanIsbnInput(code).length === 13) || isbns[0] || null;
  const publishers = Array.isArray(doc.publisher)
    ? [...new Set(doc.publisher.filter(Boolean))].slice(0, 3)
    : [];
  const subjects = Array.isArray(doc.subject)
    ? [...new Set(doc.subject.filter((s) => typeof s === 'string' && s.length <= 42))].slice(0, 10)
    : [];

  return {
    id,
    workKey: `/works/${id}`,
    title: doc.title || 'Untitled Work',
    authors,
    authorText: authors.length > 0 ? authors.join(', ') : 'Unknown Author',
    year: doc.first_publish_year || extractYearFromDate(doc.first_publish_date) || null,
    coverId: doc.cover_i || (Array.isArray(doc.covers) ? doc.covers.find((c) => c > 0) : null) || null,
    isbn: preferredIsbn,
    isbns: isbns.slice(0, 5),
    publisher: publishers[0] || null,
    publishers,
    subjects,
    editionCount: typeof doc.edition_count === 'number' ? doc.edition_count : null,
    rating:
      typeof doc.ratings_average === 'number' && doc.ratings_average > 0
        ? Number(doc.ratings_average.toFixed(1))
        : null,
    ratingCount: typeof doc.ratings_count === 'number' ? doc.ratings_count : 0,
    pages:
      typeof doc.number_of_pages_median === 'number' && doc.number_of_pages_median > 0
        ? doc.number_of_pages_median
        : null,
  };
}

function buildSearchUrl({ query, mode = 'all', subject = '', sort = 'relevance', limit = 16, offset = 0 }) {
  const params = new URLSearchParams();
  const trimmed = (query || '').trim();

  if (trimmed) {
    if (mode === 'title') {
      params.set('title', trimmed);
    } else if (mode === 'author') {
      params.set('author', trimmed);
    } else if (mode === 'isbn' || (mode === 'all' && isIsbnQuery(trimmed))) {
      params.set('isbn', cleanIsbnInput(trimmed));
    } else {
      params.set('q', trimmed);
    }
  } else if (subject) {
    params.set('subject', subject.replace(/_/g, ' '));
  }

  if (trimmed && subject) {
    params.set('subject', subject.replace(/_/g, ' '));
  }

  if (sort && sort !== 'relevance') {
    params.set('sort', sort);
  }

  params.set('limit', String(limit));
  params.set('offset', String(offset));
  params.set('fields', SEARCH_FIELDS);

  return `${BASE_URL}/search.json?${params.toString()}`;
}

export async function searchBooks({
  query = '',
  mode = 'all',
  subject = '',
  sort = 'relevance',
  limit = 16,
  offset = 0,
  signal,
}) {
  const trimmed = query.trim();
  if (!trimmed && !subject) {
    return { books: [], total: 0, offset: 0, hasMore: false };
  }

  const url = buildSearchUrl({ query: trimmed, mode, subject, sort, limit, offset });
  let data = await fetchJson(url, signal);

  // If an ISBN query yields zero results, fall back to a broad search query
  if (
    (!data.docs || data.docs.length === 0) &&
    offset === 0 &&
    trimmed &&
    (mode === 'isbn' || isIsbnQuery(trimmed))
  ) {
    const fallbackParams = new URLSearchParams({
      q: trimmed,
      limit: String(limit),
      offset: String(offset),
      fields: SEARCH_FIELDS,
    });
    data = await fetchJson(`${BASE_URL}/search.json?${fallbackParams.toString()}`, signal);
  }

  const docs = Array.isArray(data.docs) ? data.docs : [];
  const books = docs
    .filter((doc) => doc.key && String(doc.key).startsWith('/works/'))
    .map(normalizeDoc);
  const total = typeof data.numFound === 'number' ? data.numFound : books.length;

  return {
    books,
    total,
    offset,
    hasMore: offset + docs.length < total && docs.length > 0,
  };
}

export async function getSearchSuggestions(query, signal) {
  const trimmed = (query || '').trim();
  if (trimmed.length < 2) return [];

  const params = new URLSearchParams({
    limit: '6',
    fields: 'key,title,author_name,first_publish_year,cover_i,isbn',
  });

  if (isIsbnQuery(trimmed)) {
    params.set('isbn', cleanIsbnInput(trimmed));
  } else {
    params.set('q', trimmed);
  }

  const data = await fetchJson(`${BASE_URL}/search.json?${params.toString()}`, signal);
  const docs = Array.isArray(data.docs) ? data.docs : [];
  return docs
    .filter((doc) => doc.key && String(doc.key).startsWith('/works/'))
    .slice(0, 6)
    .map(normalizeDoc);
}

export async function getTrendingBooks(limit = 8, signal) {
  try {
    const data = await fetchJson(
      `${BASE_URL}/trending/weekly.json?limit=${Math.max(limit * 2, 16)}`,
      signal
    );
    const works = Array.isArray(data.works) ? data.works : [];
    const normalized = works
      .filter((w) => w.key && w.title && String(w.key).startsWith('/works/'))
      .map(normalizeDoc);

    // Prioritize books that have cover images for a polished showcase
    const withCovers = normalized.filter((b) => Boolean(b.coverId));
    const result = (withCovers.length >= limit ? withCovers : normalized).slice(0, limit);
    if (result.length > 0) return result;
  } catch (error) {
    if (error.name === 'AbortError') throw error;
  }

  // Fallback to highly-rated fiction from search endpoint
  const fallback = await searchBooks({
    subject: 'fiction',
    sort: 'rating',
    limit: limit * 2,
    signal,
  });
  const withCovers = fallback.books.filter((b) => Boolean(b.coverId));
  return (withCovers.length >= limit ? withCovers : fallback.books).slice(0, limit);
}

export async function getFeaturedCollection(limit = 4, signal) {
  const data = await searchBooks({
    subject: 'classics',
    sort: 'rating',
    limit: 16,
    signal,
  });
  const withCovers = data.books.filter((b) => Boolean(b.coverId));
  return (withCovers.length >= limit ? withCovers : data.books).slice(0, limit);
}

export async function getCategoryBooks(subjectSlug, limit = 8, signal) {
  const data = await searchBooks({
    subject: subjectSlug,
    sort: 'rating',
    limit: Math.max(limit * 2, 16),
    signal,
  });
  const withCovers = data.books.filter((b) => Boolean(b.coverId));
  return (withCovers.length >= limit ? withCovers : data.books).slice(0, limit);
}

async function fetchAuthorInfo(authorKey, signal) {
  try {
    const data = await fetchJson(`${BASE_URL}${authorKey}.json`, signal);
    return {
      key: authorKey,
      name: data.name || data.personal_name || null,
      bio: normalizeDescription(data.bio),
    };
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    return null;
  }
}

export async function getBookDetails(rawWorkId, fallbackBook = null, signal) {
  const workId = extractWorkId(rawWorkId);
  if (!workId) {
    throw new Error('Invalid book identifier.');
  }

  const workUrl = `${BASE_URL}/works/${workId}.json`;
  const editionsUrl = `${BASE_URL}/works/${workId}/editions.json?limit=25`;

  const [workData, editionsResult] = await Promise.all([
    fetchJson(workUrl, signal),
    fetchJson(editionsUrl, signal).catch((err) => {
      if (err.name === 'AbortError') throw err;
      return { entries: [] };
    }),
  ]);

  const authorKeys = Array.isArray(workData.authors)
    ? workData.authors
        .map((entry) => entry?.author?.key || entry?.key)
        .filter(Boolean)
        .slice(0, 4)
    : [];

  const authorInfos = (
    await Promise.all(authorKeys.map((key) => fetchAuthorInfo(key, signal)))
  ).filter((a) => a && a.name);

  const editions = Array.isArray(editionsResult?.entries) ? editionsResult.entries : [];

  const editionIsbn13s = [];
  const editionIsbn10s = [];
  const editionPublishers = [];
  let editionPages = null;
  let earliestYear = extractYearFromDate(workData.first_publish_date);
  let latestEditionYear = null;
  let editionCoverId = null;

  for (const ed of editions) {
    if (Array.isArray(ed.isbn_13)) {
      for (const code of ed.isbn_13) {
        if (code && !editionIsbn13s.includes(code)) editionIsbn13s.push(code);
      }
    }
    if (Array.isArray(ed.isbn_10)) {
      for (const code of ed.isbn_10) {
        if (code && !editionIsbn10s.includes(code)) editionIsbn10s.push(code);
      }
    }
    if (Array.isArray(ed.publishers)) {
      for (const pub of ed.publishers) {
        if (pub && typeof pub === 'string' && !editionPublishers.includes(pub)) {
          editionPublishers.push(pub);
        }
      }
    }
    if (!editionPages && typeof ed.number_of_pages === 'number' && ed.number_of_pages > 0) {
      editionPages = ed.number_of_pages;
    }
    const yr = extractYearFromDate(ed.publish_date);
    if (yr) {
      if (!earliestYear || yr < earliestYear) earliestYear = yr;
      if (!latestEditionYear || yr > latestEditionYear) latestEditionYear = yr;
    }
    if (!editionCoverId && Array.isArray(ed.covers)) {
      const valid = ed.covers.find((c) => typeof c === 'number' && c > 0);
      if (valid) editionCoverId = valid;
    }
  }

  const workCoverId = Array.isArray(workData.covers)
    ? workData.covers.find((c) => typeof c === 'number' && c > 0)
    : null;

  const coverId = workCoverId || fallbackBook?.coverId || editionCoverId || null;

  const authors =
    authorInfos.length > 0
      ? authorInfos.map((a) => a.name)
      : fallbackBook?.authors?.length
        ? fallbackBook.authors
        : [];

  const subjects = Array.isArray(workData.subjects)
    ? [...new Set(workData.subjects.filter((s) => typeof s === 'string' && s.trim().length > 0))].slice(0, 14)
    : fallbackBook?.subjects || [];

  const allIsbns = [
    ...editionIsbn13s,
    ...editionIsbn10s,
    ...(fallbackBook?.isbns || []),
  ];
  const uniqueIsbns = [...new Set(allIsbns.filter(Boolean))].slice(0, 6);
  const preferredIsbn =
    editionIsbn13s[0] ||
    editionIsbn10s[0] ||
    fallbackBook?.isbn ||
    uniqueIsbns[0] ||
    null;

  const publishers =
    editionPublishers.length > 0
      ? editionPublishers.slice(0, 5)
      : fallbackBook?.publishers || (fallbackBook?.publisher ? [fallbackBook.publisher] : []);

  return {
    id: workId,
    workKey: `/works/${workId}`,
    title: workData.title || fallbackBook?.title || 'Untitled Work',
    subtitle: workData.subtitle || null,
    description: normalizeDescription(workData.description),
    authors,
    authorText: authors.length > 0 ? authors.join(', ') : 'Unknown Author',
    authorBios: authorInfos.filter((a) => a.bio).slice(0, 2),
    year: fallbackBook?.year || earliestYear || latestEditionYear || null,
    firstPublishDate: workData.first_publish_date || null,
    coverId,
    isbn: preferredIsbn,
    isbn13: editionIsbn13s[0] || uniqueIsbns.find((c) => cleanIsbnInput(c).length === 13) || null,
    isbn10: editionIsbn10s[0] || uniqueIsbns.find((c) => cleanIsbnInput(c).length === 10) || null,
    isbns: uniqueIsbns,
    publisher: publishers[0] || null,
    publishers,
    subjects,
    pages: editionPages || fallbackBook?.pages || null,
    editionCount: fallbackBook?.editionCount || editionsResult?.size || editions.length || null,
    rating: fallbackBook?.rating || null,
    ratingCount: fallbackBook?.ratingCount || 0,
    openLibraryUrl: `${BASE_URL}/works/${workId}`,
    relatedSubject:
      subjects.find((s) => s.length <= 28 && /^[a-zA-Z\s-]+$/.test(s)) || null,
  };
}
