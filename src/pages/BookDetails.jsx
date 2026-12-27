import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useLocation, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Calendar,
  Building2,
  Hash,
  BookOpen,
  Layers,
  ExternalLink,
  Copy,
  Star,
} from 'lucide-react';
import CoverImage from '../components/CoverImage';
import BookCard from '../components/BookCard';
import Loader, { ErrorState } from '../components/Loader';
import { getBookDetails, searchBooks } from '../services/openLibrary';
import { useReadingList, READING_STATUSES } from '../context/ReadingListContext';

export default function BookDetails() {
  const { workId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { books: savedBooks, isInReadingList, toggleBook, updateBookStatus, showToast } =
    useReadingList();

  const savedMatch = savedBooks.find((b) => b.id === workId) || null;
  const fallbackBook = location.state?.book || savedMatch || null;
  const fallbackRef = useRef(fallbackBook);
  fallbackRef.current = fallbackBook;

  const [book, setBook] = useState(fallbackBook);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [related, setRelated] = useState([]);

  const loadDetails = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const details = await getBookDetails(workId, fallbackRef.current, signal);
      setBook(details);
      document.title = `${details.title} — TEN Book Engine`;

      // Fetch related books from same subject if available
      if (details.relatedSubject) {
        try {
          const rel = await searchBooks({
            subject: details.relatedSubject.toLowerCase(),
            sort: 'rating',
            limit: 6,
            signal,
          });
          setRelated(rel.books.filter((b) => b.id !== details.id).slice(0, 4));
        } catch {
          setRelated([]);
        }
      } else {
        setRelated([]);
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err.message);
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, [workId]);

  useEffect(() => {
    const controller = new AbortController();
    setBook(fallbackRef.current);
    setRelated([]);
    loadDetails(controller.signal);
    return () => controller.abort();
  }, [workId, loadDetails]);

  const saved = book ? isInReadingList(book.id) : false;
  const savedEntry = book ? savedBooks.find((b) => b.id === book.id) : null;

  const handleCopyIsbn = async (isbn) => {
    try {
      await navigator.clipboard.writeText(isbn);
      showToast(`Copied ISBN ${isbn} to clipboard.`, 'info');
    } catch {
      showToast('Could not copy ISBN automatically.', 'neutral');
    }
  };

  if (loading && !book) {
    return (
      <div className="container details-page">
        <Loader label="Loading book details from Open Library…" />
      </div>
    );
  }

  if (error && !book) {
    return (
      <div className="container details-page">
        <div className="breadcrumbs">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="btn btn-ghost btn-sm"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            Go Back
          </button>
        </div>
        <ErrorState
          title="Book details unavailable"
          message={error}
          onRetry={() => loadDetails()}
        />
      </div>
    );
  }

  if (!book) return null;

  return (
    <div className="page-transition details-page">
      <div className="container">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link to="/" className="breadcrumb-link">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <Link to="/search" className="breadcrumb-link">
            Explore
          </Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
            {book.title}
          </span>
        </nav>

        <div className="details-layout">
          {/* Left Sticky Cover + Actions */}
          <aside className="details-cover-column">
            <div className="details-cover-box">
              <CoverImage
                coverId={book.coverId}
                title={book.title}
                author={book.authorText}
                size="L"
                className=""
                largeFallback
                loading="eager"
              />
            </div>

            <div className="details-action-stack">
              <button
                type="button"
                className={`btn btn-lg ${saved ? 'btn-soft' : 'btn-primary'}`}
                onClick={() => toggleBook(book)}
                aria-pressed={saved}
              >
                {saved ? (
                  <>
                    <BookmarkCheck size={19} aria-hidden="true" />
                    In My Reading List
                  </>
                ) : (
                  <>
                    <Bookmark size={19} aria-hidden="true" />
                    Add to Reading List
                  </>
                )}
              </button>

              {saved && savedEntry ? (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <label
                    htmlFor="detail-status-select"
                    style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-secondary)' }}
                  >
                    Status
                  </label>
                  <select
                    id="detail-status-select"
                    className="status-select"
                    value={savedEntry.status || 'want'}
                    onChange={(e) => updateBookStatus(book.id, e.target.value)}
                  >
                    {READING_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              <a
                href={book.openLibraryUrl || `https://openlibrary.org/works/${book.id}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary"
              >
                <ExternalLink size={16} aria-hidden="true" />
                View on Open Library
              </a>
            </div>
          </aside>

          {/* Right Info Column */}
          <div className="details-info-column">
            <h1 className="details-title">{book.title}</h1>
            {book.subtitle ? <p className="details-subtitle">{book.subtitle}</p> : null}

            <p className="details-authors">
              by{' '}
              {book.authors && book.authors.length > 0 ? (
                book.authors.map((author, idx) => (
                  <span key={author}>
                    {idx > 0 ? ', ' : ''}
                    <Link
                      to={`/search?q=${encodeURIComponent(author)}&mode=author`}
                      className="details-author-link"
                    >
                      {author}
                    </Link>
                  </span>
                ))
              ) : (
                <span>Unknown Author</span>
              )}
            </p>

            {error ? (
              <div
                role="alert"
                style={{
                  padding: '12px 16px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--danger-soft)',
                  color: 'var(--danger)',
                  fontSize: '0.9rem',
                  marginBottom: '20px',
                }}
              >
                Some additional details could not be loaded: {error}
              </div>
            ) : null}

            {/* Metadata Grid */}
            <div className="details-meta-grid">
              <div className="meta-tile">
                <div className="meta-tile-label">
                  <Calendar size={13} aria-hidden="true" />
                  Published
                </div>
                <div className="meta-tile-value">
                  {book.year || book.firstPublishDate || 'Unavailable'}
                </div>
              </div>

              <div className="meta-tile">
                <div className="meta-tile-label">
                  <Building2 size={13} aria-hidden="true" />
                  Publisher
                </div>
                <div className="meta-tile-value">
                  {book.publisher || (loading ? 'Loading…' : 'Unavailable')}
                </div>
              </div>

              <div className="meta-tile">
                <div className="meta-tile-label">
                  <Hash size={13} aria-hidden="true" />
                  ISBN
                </div>
                <div className="meta-tile-value" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>{book.isbn || (loading ? 'Loading…' : 'Unavailable')}</span>
                  {book.isbn ? (
                    <button
                      type="button"
                      onClick={() => handleCopyIsbn(book.isbn)}
                      aria-label={`Copy ISBN ${book.isbn}`}
                      title="Copy ISBN"
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--accent-text)',
                        padding: '2px',
                        display: 'inline-flex',
                      }}
                    >
                      <Copy size={14} aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="meta-tile">
                <div className="meta-tile-label">
                  <BookOpen size={13} aria-hidden="true" />
                  Pages
                </div>
                <div className="meta-tile-value">
                  {book.pages ? `${book.pages} pages` : loading ? 'Loading…' : 'Unavailable'}
                </div>
              </div>

              <div className="meta-tile">
                <div className="meta-tile-label">
                  <Layers size={13} aria-hidden="true" />
                  Editions
                </div>
                <div className="meta-tile-value">
                  {book.editionCount
                    ? book.editionCount.toLocaleString()
                    : loading
                      ? 'Loading…'
                      : 'Unavailable'}
                </div>
              </div>

              <div className="meta-tile">
                <div className="meta-tile-label">
                  <Star size={13} aria-hidden="true" />
                  Reader Rating
                </div>
                <div className="meta-tile-value">
                  {book.rating
                    ? `${book.rating} / 5${book.ratingCount ? ` (${book.ratingCount})` : ''}`
                    : 'Not yet rated'}
                </div>
              </div>
            </div>

            {/* Description */}
            <div className="details-block">
              <h2 className="details-block-title">About This Book</h2>
              {loading && !book.description ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div className="skeleton skeleton-line" style={{ width: '100%' }} />
                  <div className="skeleton skeleton-line" style={{ width: '94%' }} />
                  <div className="skeleton skeleton-line" style={{ width: '76%' }} />
                </div>
              ) : book.description ? (
                <p className="details-description">{book.description}</p>
              ) : (
                <p className="details-muted-note">
                  A full description is not currently available for this edition on Open Library.
                  You can still explore its subjects, publication metadata, or view additional
                  editions on Open Library.
                </p>
              )}
            </div>

            {/* Subjects / Categories */}
            <div className="details-block">
              <h2 className="details-block-title">Subjects &amp; Categories</h2>
              {book.subjects && book.subjects.length > 0 ? (
                <div className="subjects-wrap">
                  {book.subjects.map((subject) => (
                    <Link
                      key={subject}
                      to={`/search?subject=${encodeURIComponent(subject.toLowerCase())}`}
                      className="subject-tag"
                    >
                      {subject}
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="details-muted-note">
                  {loading ? 'Loading subjects…' : 'No subjects listed for this work.'}
                </p>
              )}
            </div>

            {/* Additional Publication Details */}
            {(book.publishers && book.publishers.length > 1) ||
            (book.isbns && book.isbns.length > 1) ? (
              <div className="details-block">
                <h2 className="details-block-title">Edition Identifiers</h2>
                {book.publishers && book.publishers.length > 1 ? (
                  <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>
                    <strong style={{ color: 'var(--text-primary)' }}>Publishers:</strong>{' '}
                    {book.publishers.join(', ')}
                  </p>
                ) : null}
                {book.isbns && book.isbns.length > 0 ? (
                  <div>
                    <span style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      Known ISBNs:
                    </span>
                    <div className="isbn-list">
                      {book.isbns.map((code) => (
                        <button
                          key={code}
                          type="button"
                          className="isbn-code"
                          onClick={() => handleCopyIsbn(code)}
                          title="Click to copy ISBN"
                        >
                          {code}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* Author Bios */}
            {book.authorBios && book.authorBios.length > 0 ? (
              <div className="details-block">
                <h2 className="details-block-title">About the Author</h2>
                {book.authorBios.map((author) => (
                  <div key={author.key} className="author-bio-item">
                    <div className="author-bio-name">{author.name}</div>
                    <p className="author-bio-text">{author.bio}</p>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        {/* Related Books */}
        {related.length > 0 ? (
          <section className="section" style={{ paddingBottom: '8px' }} aria-labelledby="related-heading">
            <div className="section-header">
              <div>
                <p className="section-kicker">Keep Reading</p>
                <h2 id="related-heading" className="section-title">
                  Similar Books to Explore
                </h2>
              </div>
              {book.relatedSubject ? (
                <Link
                  to={`/search?subject=${encodeURIComponent(book.relatedSubject.toLowerCase())}`}
                  className="section-link"
                >
                  More in {book.relatedSubject} →
                </Link>
              ) : null}
            </div>

            <div className="book-grid">
              {related.map((relBook) => (
                <BookCard key={relBook.id} book={relBook} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
