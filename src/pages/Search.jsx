import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { BookX, ArrowDown, SlidersHorizontal, Sparkles } from 'lucide-react';
import SearchBar from '../components/SearchBar';
import BookCard from '../components/BookCard';
import { BookSkeletonGrid, ErrorState } from '../components/Loader';
import { CATEGORIES, searchBooks, getTrendingBooks } from '../services/openLibrary';

const PAGE_SIZE = 16;

const SEARCH_MODES = [
  { value: 'all', label: 'All Fields' },
  { value: 'title', label: 'Title' },
  { value: 'author', label: 'Author' },
  { value: 'isbn', label: 'ISBN' },
];

const SORT_OPTIONS = [
  { value: 'relevance', label: 'Best Match' },
  { value: 'rating', label: 'Highest Rated' },
  { value: 'new', label: 'Newest First' },
  { value: 'old', label: 'Oldest First' },
  { value: 'editions', label: 'Most Editions' },
];

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const mode = SEARCH_MODES.some((m) => m.value === searchParams.get('mode'))
    ? searchParams.get('mode')
    : 'all';
  const subject = searchParams.get('subject') || '';
  const sort = SORT_OPTIONS.some((s) => s.value === searchParams.get('sort'))
    ? searchParams.get('sort')
    : 'relevance';

  const [books, setBooks] = useState([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [isDiscoveryMode, setIsDiscoveryMode] = useState(false);

  const activeCategory = CATEGORIES.find((c) => c.slug === subject);
  const hasActiveFilter = Boolean(query.trim() || subject);

  const updateParams = (updates) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, val]) => {
      if (val && !(key === 'mode' && val === 'all') && !(key === 'sort' && val === 'relevance')) {
        next.set(key, val);
      } else {
        next.delete(key);
      }
    });
    setSearchParams(next);
  };

  const fetchResults = useCallback(
    async ({ offset = 0, append = false, signal } = {}) => {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
        setError('');
      }

      try {
        if (!query.trim() && !subject) {
          setIsDiscoveryMode(true);
          const trending = await getTrendingBooks(16, signal);
          setBooks(trending);
          setTotal(trending.length);
          setHasMore(false);
        } else {
          setIsDiscoveryMode(false);
          const result = await searchBooks({
            query,
            mode,
            subject,
            sort,
            limit: PAGE_SIZE,
            offset,
            signal,
          });
          setBooks((prev) => {
            if (!append) return result.books;
            const seen = new Set(prev.map((b) => b.id));
            return [...prev, ...result.books.filter((b) => !seen.has(b.id))];
          });
          setTotal(result.total);
          setHasMore(result.hasMore);
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message);
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [query, mode, subject, sort]
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchResults({ offset: 0, append: false, signal: controller.signal });
    return () => controller.abort();
  }, [fetchResults]);

  const handleLoadMore = () => {
    if (loadingMore || !hasMore) return;
    fetchResults({ offset: books.length, append: true });
  };

  const handleClearFilters = () => {
    setSearchParams({});
  };

  const pageHeading = query.trim()
    ? `Results for “${query.trim()}”`
    : activeCategory
      ? activeCategory.label
      : subject
        ? subject.replace(/_/g, ' ')
        : 'Explore Books';

  return (
    <div className="page-transition">
      <section className="page-header">
        <div className="container">
          <h1 className="page-title">{pageHeading}</h1>
          <p className="page-subtitle">
            {activeCategory
              ? activeCategory.description
              : 'Search millions of books by title, author, or ISBN with live Open Library results.'}
          </p>

          <div className="search-controls-stack">
            <SearchBar
              initialValue={query}
              onSearch={(newQuery) => updateParams({ q: newQuery })}
              placeholder={
                mode === 'author'
                  ? 'Search by author name (e.g. Agatha Christie)...'
                  : mode === 'title'
                    ? 'Search by book title (e.g. The Hobbit)...'
                    : mode === 'isbn'
                      ? 'Enter ISBN-10 or ISBN-13 (e.g. 9780439708180)...'
                      : 'Search by title, author, or ISBN...'
              }
              label="Search the TEN Book Engine catalog"
            />

            <div className="search-modes-row">
              <div className="mode-tabs" role="group" aria-label="Search field filter">
                {SEARCH_MODES.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    className={`mode-tab ${mode === item.value ? 'is-active' : ''}`}
                    aria-pressed={mode === item.value}
                    onClick={() => updateParams({ mode: item.value })}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {hasActiveFilter ? (
                <div className="sort-control">
                  <SlidersHorizontal size={15} aria-hidden="true" />
                  <label htmlFor="sort-select">Sort:</label>
                  <select
                    id="sort-select"
                    className="sort-select"
                    value={sort}
                    onChange={(e) => updateParams({ sort: e.target.value })}
                  >
                    {SORT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
            </div>

            <div className="category-pills-bar" role="group" aria-label="Filter by category">
              <button
                type="button"
                className={`filter-pill ${!subject ? 'is-active' : ''}`}
                onClick={() => updateParams({ subject: '' })}
              >
                All Categories
              </button>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  className={`filter-pill ${subject === cat.slug ? 'is-active' : ''}`}
                  onClick={() =>
                    updateParams({ subject: subject === cat.slug ? '' : cat.slug })
                  }
                >
                  {cat.label}
                </button>
              ))}
              {subject && !activeCategory ? (
                <button
                  type="button"
                  className="filter-pill is-active"
                  onClick={() => updateParams({ subject: '' })}
                >
                  {subject.replace(/_/g, ' ')} ×
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {!loading && !error && books.length > 0 ? (
            <div className="results-toolbar">
              <p className="results-count">
                {isDiscoveryMode ? (
                  <>
                    <Sparkles
                      size={15}
                      style={{ display: 'inline', verticalAlign: '-2px', marginRight: '6px', color: 'var(--accent)' }}
                      aria-hidden="true"
                    />
                    Showing <strong>{books.length}</strong> trending books across Open Library
                  </>
                ) : (
                  <>
                    Showing <strong>{books.length}</strong> of{' '}
                    <strong>{total.toLocaleString()}</strong> books
                    {mode !== 'all' ? ` (matching ${mode})` : ''}
                  </>
                )}
              </p>

              {hasActiveFilter ? (
                <button type="button" className="btn btn-ghost btn-sm" onClick={handleClearFilters}>
                  Reset filters
                </button>
              ) : null}
            </div>
          ) : null}

          {loading ? (
            <BookSkeletonGrid count={12} />
          ) : error ? (
            <ErrorState
              title="Search couldn't complete"
              message={error}
              onRetry={() => fetchResults({ offset: 0, append: false })}
            />
          ) : books.length === 0 ? (
            <div className="state-card">
              <div className="state-icon" aria-hidden="true">
                <BookX size={28} />
              </div>
              <h2 className="state-title">No books found</h2>
              <p className="state-text">
                We couldn’t find any matches for{' '}
                {query.trim() ? `“${query.trim()}”` : 'your current filters'}. Try checking the
                spelling, switching search fields, or browsing a category.
              </p>
              <div className="state-actions">
                <button type="button" className="btn btn-primary" onClick={handleClearFilters}>
                  Browse Trending Books
                </button>
                <Link to="/search?q=harry+potter" className="btn btn-secondary">
                  Try “Harry Potter”
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="book-grid">
                {books.map((book) => (
                  <BookCard key={book.id} book={book} />
                ))}
              </div>

              {hasMore ? (
                <div className="load-more-wrap">
                  <button
                    type="button"
                    className="btn btn-secondary btn-lg"
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                  >
                    {loadingMore ? (
                      <>
                        <span className="spinner spinner-sm" aria-hidden="true" />
                        Loading more books…
                      </>
                    ) : (
                      <>
                        <ArrowDown size={17} aria-hidden="true" />
                        Load More Books
                      </>
                    )}
                  </button>
                  <p className="load-more-hint">
                    Loaded {books.length.toLocaleString()} of {total.toLocaleString()} results
                  </p>
                </div>
              ) : null}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
