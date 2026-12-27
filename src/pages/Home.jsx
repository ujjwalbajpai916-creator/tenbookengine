import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Compass,
  Clock,
  FlaskConical,
  Brain,
  Feather,
  Rocket,
  Wand2,
  SearchCode,
  ShieldCheck,
  Sparkles,
  Globe,
  Star,
} from 'lucide-react';
import SearchBar from '../components/SearchBar';
import BookCard from '../components/BookCard';
import CoverImage from '../components/CoverImage';
import { BookSkeletonGrid, ErrorState } from '../components/Loader';
import {
  CATEGORIES,
  getTrendingBooks,
  getFeaturedCollection,
} from '../services/openLibrary';
import { useReadingList } from '../context/ReadingListContext';

const CATEGORY_ICONS = {
  fiction: Feather,
  science_fiction: Rocket,
  fantasy: Wand2,
  mystery: SearchCode,
  biography: BookOpen,
  history: Clock,
  science: FlaskConical,
  psychology: Brain,
};

const QUICK_SEARCHES = ['Harry Potter', 'Dune', 'Atomic Habits', 'Agatha Christie'];

export default function Home() {
  const { isInReadingList, toggleBook } = useReadingList();

  const [trending, setTrending] = useState([]);
  const [trendingLoading, setTrendingLoading] = useState(true);
  const [trendingError, setTrendingError] = useState('');

  const [featured, setFeatured] = useState([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [featuredError, setFeaturedError] = useState('');

  const loadTrending = useCallback(async (signal) => {
    setTrendingLoading(true);
    setTrendingError('');
    try {
      const books = await getTrendingBooks(8, signal);
      setTrending(books);
    } catch (err) {
      if (err.name !== 'AbortError') {
        setTrendingError(err.message);
      }
    } finally {
      if (!signal?.aborted) {
        setTrendingLoading(false);
      }
    }
  }, []);

  const loadFeatured = useCallback(async (signal) => {
    setFeaturedLoading(true);
    setFeaturedError('');
    try {
      const books = await getFeaturedCollection(4, signal);
      setFeatured(books);
    } catch (err) {
      if (err.name !== 'AbortError') {
        setFeaturedError(err.message);
      }
    } finally {
      if (!signal?.aborted) {
        setFeaturedLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadTrending(controller.signal);
    loadFeatured(controller.signal);
    return () => controller.abort();
  }, [loadTrending, loadFeatured]);

  const heroBooks = trending.slice(0, 3);

  return (
    <div className="page-transition">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="container hero-grid">
          <div>
            <div className="hero-eyebrow">
              <Sparkles size={14} aria-hidden="true" />
              Powered by Open Library · Free &amp; Open Catalog
            </div>

            <h1 className="hero-title">
              Discover Your Next <span className="hero-title-accent">Favourite Book.</span>
            </h1>

            <p className="hero-subtitle">
              TEN Book Engine connects readers with millions of titles across every genre. Search
              instantly by title, author, or ISBN, inspect rich edition details, and build a
              personal reading list saved right in your browser.
            </p>

            <div className="hero-search-container">
              <SearchBar
                variant="hero"
                label="Search books by title, author, or ISBN"
                placeholder="Search title, author, or ISBN (e.g. 9780439708180)..."
              />
            </div>

            <div className="hero-quick-links" aria-label="Popular searches">
              <span>Popular:</span>
              {QUICK_SEARCHES.map((term) => (
                <Link
                  key={term}
                  to={`/search?q=${encodeURIComponent(term)}`}
                  className="quick-chip"
                >
                  {term}
                </Link>
              ))}
            </div>

            <div className="stats-strip" aria-label="Platform highlights">
              <div>
                <div className="stat-value">20M+</div>
                <div className="stat-label">Open Library editions</div>
              </div>
              <div>
                <div className="stat-value">100% Free</div>
                <div className="stat-label">No sign-up or paywall</div>
              </div>
              <div>
                <div className="stat-value">Private</div>
                <div className="stat-label">Saved locally in browser</div>
              </div>
            </div>
          </div>

          {/* Live Hero Cover Trio */}
          <div className="hero-showcase" aria-label="Trending book covers">
            {trendingLoading
              ? [0, 1, 2].map((i) => <div key={i} className="skeleton hero-book-skeleton" />)
              : heroBooks.map((book) => (
                  <Link
                    key={book.id}
                    to={`/book/${book.id}`}
                    state={{ book }}
                    className="hero-book-tile"
                    title={`${book.title} — ${book.authorText}`}
                  >
                    <CoverImage
                      coverId={book.coverId}
                      title={book.title}
                      author={book.authorText}
                      size="L"
                      className=""
                      loading="eager"
                    />
                  </Link>
                ))}
          </div>
        </div>
      </section>

      {/* Trending & Popular Books */}
      <section className="section" aria-labelledby="trending-heading">
        <div className="container">
          <div className="section-header">
            <div>
              <p className="section-kicker">Updated Live</p>
              <h2 id="trending-heading" className="section-title">
                Trending &amp; Popular Books
              </h2>
              <p className="section-subtitle">
                Books readers are discovering, borrowing, and talking about this week.
              </p>
            </div>
            <Link to="/search?sort=rating&subject=fiction" className="section-link">
              Explore more books
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          {trendingLoading ? (
            <BookSkeletonGrid count={8} />
          ) : trendingError ? (
            <ErrorState
              title="Could not load trending books"
              message={trendingError}
              onRetry={() => loadTrending()}
            />
          ) : (
            <div className="book-grid">
              {trending.map((book) => (
                <BookCard key={book.id} book={book} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Featured Book Collection */}
      <section className="section section-surface" aria-labelledby="featured-heading">
        <div className="container">
          <div className="section-header">
            <div>
              <p className="section-kicker">Editors’ Shelf</p>
              <h2 id="featured-heading" className="section-title">
                Featured Classic Collection
              </h2>
              <p className="section-subtitle">
                Timeless, top-rated works curated directly from Open Library’s highest-rated
                classics.
              </p>
            </div>
            <Link to="/search?subject=classics&sort=rating" className="section-link">
              View full collection
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          {featuredLoading ? (
            <div className="featured-grid" aria-busy="true">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="featured-card">
                  <div className="skeleton" style={{ aspectRatio: '2 / 3', borderRadius: '12px' }} />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div className="skeleton skeleton-line w-40" />
                    <div className="skeleton skeleton-line w-80" style={{ height: '20px' }} />
                    <div className="skeleton skeleton-line w-60" />
                    <div className="skeleton skeleton-line w-40" style={{ marginTop: 'auto', height: '36px' }} />
                  </div>
                </div>
              ))}
            </div>
          ) : featuredError ? (
            <ErrorState
              title="Could not load featured collection"
              message={featuredError}
              onRetry={() => loadFeatured()}
            />
          ) : (
            <div className="featured-grid">
              {featured.map((book) => {
                const saved = isInReadingList(book.id);
                return (
                  <article key={book.id} className="featured-card">
                    <Link
                      to={`/book/${book.id}`}
                      state={{ book }}
                      className="featured-cover"
                      aria-label={`Read details for ${book.title}`}
                    >
                      <CoverImage
                        coverId={book.coverId}
                        title={book.title}
                        author={book.authorText}
                        size="M"
                        className=""
                      />
                    </Link>

                    <div className="featured-body">
                      <div className="featured-meta-row">
                        <span className="pill">Classic</span>
                        {book.rating ? (
                          <span className="pill pill-neutral">
                            <Star size={12} fill="#d97706" color="#d97706" aria-hidden="true" />
                            {book.rating}
                          </span>
                        ) : null}
                        {book.year ? (
                          <span className="pill pill-neutral">{book.year}</span>
                        ) : null}
                      </div>

                      <h3 className="featured-title">
                        <Link to={`/book/${book.id}`} state={{ book }}>
                          {book.title}
                        </Link>
                      </h3>
                      <p className="featured-author">{book.authorText}</p>

                      <p className="featured-stats">
                        {book.editionCount ? `${book.editionCount.toLocaleString()} editions` : 'Open Library Work'}
                        {book.pages ? ` · ~${book.pages} pages` : ''}
                      </p>

                      <div className="featured-actions">
                        <Link
                          to={`/book/${book.id}`}
                          state={{ book }}
                          className="btn btn-secondary btn-sm"
                        >
                          View Details
                        </Link>
                        <button
                          type="button"
                          className={`btn btn-sm ${saved ? 'btn-soft' : 'btn-primary'}`}
                          onClick={() => toggleBook(book)}
                        >
                          {saved ? (
                            <>
                              <BookmarkCheck size={15} aria-hidden="true" />
                              Saved
                            </>
                          ) : (
                            <>
                              <Bookmark size={15} aria-hidden="true" />
                              Save Book
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Browse by Categories */}
      <section className="section" aria-labelledby="categories-heading">
        <div className="container">
          <div className="section-header">
            <div>
              <p className="section-kicker">Curated Subjects</p>
              <h2 id="categories-heading" className="section-title">
                Browse by Categories
              </h2>
              <p className="section-subtitle">
                Jump straight into a genre and uncover acclaimed books tailored to your curiosity.
              </p>
            </div>
          </div>

          <div className="categories-grid">
            {CATEGORIES.map((category) => {
              const Icon = CATEGORY_ICONS[category.slug] || Compass;
              return (
                <Link
                  key={category.slug}
                  to={`/search?subject=${encodeURIComponent(category.slug)}`}
                  className="category-card"
                  style={{ '--cat-color': category.color }}
                >
                  <span className="category-icon-box" aria-hidden="true">
                    <Icon size={22} />
                  </span>
                  <div>
                    <h3 className="category-card-title">{category.label}</h3>
                    <p className="category-card-desc">{category.description}</p>
                  </div>
                  <span className="category-card-arrow">
                    Explore
                    <ArrowRight size={14} aria-hidden="true" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* About Section */}
      <section className="section" id="about" style={{ paddingTop: '8px' }} aria-labelledby="about-heading">
        <div className="container">
          <div className="about-banner">
            <div>
              <p className="about-kicker">About TEN Book Engine</p>
              <h2 id="about-heading" className="about-title">
                Built for calm, distraction-free book discovery.
              </h2>
              <p className="about-copy">
                Whether you are chasing a specific ISBN, exploring a new author’s backlist, or
                curating your next weekend read, TEN Book Engine delivers fast, real-time catalog
                search paired with a private personal reading list that never requires an account.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                <Link to="/search" className="btn btn-primary btn-lg">
                  Start Exploring
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
                <Link
                  to="/reading-list"
                  className="btn btn-secondary btn-lg"
                  style={{
                    background: 'rgba(255,255,255,0.1)',
                    borderColor: 'rgba(255,255,255,0.22)',
                    color: '#ffffff',
                  }}
                >
                  Open Reading List
                </Link>
              </div>
            </div>

            <div className="about-features">
              <div className="about-feature-card">
                <span className="about-feature-icon" aria-hidden="true">
                  <Globe size={19} />
                </span>
                <div>
                  <div className="about-feature-title">Live Open Library Data</div>
                  <div className="about-feature-desc">
                    Real-time title, author, ISBN, cover, and edition records straight from the open
                    catalog.
                  </div>
                </div>
              </div>

              <div className="about-feature-card">
                <span className="about-feature-icon" aria-hidden="true">
                  <Bookmark size={19} />
                </span>
                <div>
                  <div className="about-feature-title">Smart Reading List</div>
                  <div className="about-feature-desc">
                    Track Want to Read, Reading, and Finished books with duplicate protection.
                  </div>
                </div>
              </div>

              <div className="about-feature-card">
                <span className="about-feature-icon" aria-hidden="true">
                  <ShieldCheck size={19} />
                </span>
                <div>
                  <div className="about-feature-title">Zero Accounts, Zero Tracking</div>
                  <div className="about-feature-desc">
                    Your library and theme preferences persist strictly inside your own browser.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
