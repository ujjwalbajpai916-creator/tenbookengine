import { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Trash2, Search, ArrowRight, X } from 'lucide-react';
import CoverImage from '../components/CoverImage';
import { useReadingList, READING_STATUSES } from '../context/ReadingListContext';

export default function ReadingList() {
  const { books, removeBook, updateBookStatus, clearReadingList } = useReadingList();
  const [statusFilter, setStatusFilter] = useState('all');
  const [filterText, setFilterText] = useState('');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  useEffect(() => {
    if (!confirmClearOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setConfirmClearOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmClearOpen]);

  const counts = useMemo(() => {
    const map = { all: books.length, want: 0, reading: 0, finished: 0 };
    for (const book of books) {
      const key = book.status || 'want';
      if (key in map) map[key] += 1;
    }
    return map;
  }, [books]);

  const filteredBooks = useMemo(() => {
    const needle = filterText.trim().toLowerCase();
    return books.filter((book) => {
      const matchesStatus =
        statusFilter === 'all' || (book.status || 'want') === statusFilter;
      const matchesText =
        !needle ||
        book.title.toLowerCase().includes(needle) ||
        (book.authorText || '').toLowerCase().includes(needle);
      return matchesStatus && matchesText;
    });
  }, [books, statusFilter, filterText]);

  return (
    <div className="page-transition">
      <section className="page-header">
        <div className="container">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: '16px',
            }}
          >
            <div>
              <h1 className="page-title">My Reading List</h1>
              <p className="page-subtitle">
                Your personal bookshelf saved privately in this browser — no account required.
              </p>
            </div>

            {books.length > 0 ? (
              <button
                type="button"
                className="btn btn-danger-soft btn-sm"
                onClick={() => setConfirmClearOpen(true)}
              >
                <Trash2 size={15} aria-hidden="true" />
                Clear All ({books.length})
              </button>
            ) : null}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {books.length === 0 ? (
            <div className="state-card">
              <div className="state-icon" aria-hidden="true">
                <Bookmark size={28} />
              </div>
              <h2 className="state-title">Your reading list is empty</h2>
              <p className="state-text">
                Start discovering books by title, author, or ISBN and save your favourites here.
                They’ll stay right here even after you refresh or close your browser.
              </p>
              <div className="state-actions">
                <Link to="/search" className="btn btn-primary btn-lg">
                  Explore Books
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
                <Link to="/" className="btn btn-secondary btn-lg">
                  Back to Home
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="reading-list-toolbar">
                <div className="status-tabs" role="tablist" aria-label="Filter by reading status">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={statusFilter === 'all'}
                    className={`mode-tab ${statusFilter === 'all' ? 'is-active' : ''}`}
                    onClick={() => setStatusFilter('all')}
                  >
                    All ({counts.all})
                  </button>
                  {READING_STATUSES.map((s) => (
                    <button
                      key={s.value}
                      type="button"
                      role="tab"
                      aria-selected={statusFilter === s.value}
                      className={`mode-tab ${statusFilter === s.value ? 'is-active' : ''}`}
                      onClick={() => setStatusFilter(s.value)}
                    >
                      {s.label} ({counts[s.value]})
                    </button>
                  ))}
                </div>

                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    maxWidth: '280px',
                  }}
                >
                  <label htmlFor="reading-list-filter" className="sr-only">
                    Filter saved books
                  </label>
                  <Search
                    size={16}
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      left: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--text-muted)',
                      pointerEvents: 'none',
                    }}
                  />
                  <input
                    id="reading-list-filter"
                    type="search"
                    className="form-input"
                    value={filterText}
                    onChange={(e) => setFilterText(e.target.value)}
                    placeholder="Filter saved books..."
                    style={{ paddingLeft: '36px' }}
                  />
                </div>
              </div>

              {filteredBooks.length === 0 ? (
                <div className="state-card">
                  <div className="state-icon" aria-hidden="true">
                    <Search size={26} />
                  </div>
                  <h2 className="state-title">No matching saved books</h2>
                  <p className="state-text">
                    No books in your reading list match the selected filter.
                  </p>
                  <div className="state-actions">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => {
                        setStatusFilter('all');
                        setFilterText('');
                      }}
                    >
                      Show All Saved Books
                    </button>
                  </div>
                </div>
              ) : (
                <div className="reading-list-grid">
                  {filteredBooks.map((book) => (
                    <article key={book.id} className="saved-book-card">
                      <Link
                        to={`/book/${book.id}`}
                        state={{ book }}
                        className="saved-book-cover"
                        aria-label={`View details for ${book.title}`}
                      >
                        <CoverImage
                          coverId={book.coverId}
                          title={book.title}
                          author={book.authorText}
                          size="M"
                          className=""
                        />
                      </Link>

                      <div className="saved-book-body">
                        <Link
                          to={`/book/${book.id}`}
                          state={{ book }}
                          className="saved-book-title"
                        >
                          {book.title}
                        </Link>
                        <p className="saved-book-author">{book.authorText}</p>
                        <p className="saved-book-meta">
                          {book.year ? `Published ${book.year}` : 'Year unavailable'}
                          {book.isbn ? ` · ISBN ${book.isbn}` : ''}
                        </p>

                        <div className="saved-book-actions">
                          <label htmlFor={`status-${book.id}`} className="sr-only">
                            Reading status for {book.title}
                          </label>
                          <select
                            id={`status-${book.id}`}
                            className="status-select"
                            value={book.status || 'want'}
                            onChange={(e) => updateBookStatus(book.id, e.target.value)}
                          >
                            {READING_STATUSES.map((s) => (
                              <option key={s.value} value={s.value}>
                                {s.label}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            className="btn btn-danger-soft btn-sm"
                            onClick={() => removeBook(book.id)}
                            aria-label={`Remove ${book.title} from reading list`}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                            Remove
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {confirmClearOpen ? (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmClearOpen(false);
          }}
        >
          <div className="modal-card">
            <div className="modal-header">
              <h2 id="clear-modal-title" className="modal-title">
                Clear reading list?
              </h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setConfirmClearOpen(false)}
                aria-label="Close confirmation dialog"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <p className="modal-body-text">
              This will remove all {books.length} saved books from your browser’s reading list.
              This action cannot be undone.
            </p>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmClearOpen(false)}
              >
                Keep Books
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ background: 'var(--danger)' }}
                onClick={() => {
                  clearReadingList();
                  setConfirmClearOpen(false);
                }}
              >
                Clear All Books
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
