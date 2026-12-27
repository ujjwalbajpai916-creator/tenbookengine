import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { BookOpen, Home, Search, Bookmark, Moon, Sun, Menu, X } from 'lucide-react';
import { useReadingList } from '../context/ReadingListContext';
import { useTheme } from '../context/ThemeContext';

export default function Navbar() {
  const { count } = useReadingList();
  const { isDark, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="navbar">
        <div className="container navbar-inner">
          <Link to="/" className="brand-logo" aria-label="TEN Book Engine Home">
            <span className="brand-mark" aria-hidden="true">
              <BookOpen size={20} strokeWidth={2.2} />
            </span>
            <span className="brand-wordmark">
              <span className="brand-name">TEN Book Engine</span>
              <span className="brand-tag">Discovery Library</span>
            </span>
          </Link>

          <nav className="nav-links" aria-label="Primary navigation">
            <NavLink to="/" end className="nav-link">
              <Home size={16} aria-hidden="true" />
              Home
            </NavLink>
            <NavLink to="/search" className="nav-link">
              <Search size={16} aria-hidden="true" />
              Explore
            </NavLink>
            <NavLink to="/reading-list" className="nav-link">
              <Bookmark size={16} aria-hidden="true" />
              Reading List
              {count > 0 ? (
                <span className="nav-badge" aria-label={`${count} saved books`}>
                  {count}
                </span>
              ) : null}
            </NavLink>
          </nav>

          <div className="nav-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Light mode' : 'Dark mode'}
            >
              {isDark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
            </button>

            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
            >
              <Menu size={20} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {mobileOpen ? (
        <>
          <div
            className="mobile-drawer-overlay"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside
            id="mobile-nav-drawer"
            className="mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
          >
            <div className="mobile-drawer-header">
              <span className="brand-name">TEN Book Engine</span>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <nav className="mobile-drawer-links" aria-label="Mobile navigation links">
              <NavLink to="/" end className="mobile-drawer-link">
                <span className="mobile-drawer-link-left">
                  <Home size={18} aria-hidden="true" />
                  Home
                </span>
              </NavLink>
              <NavLink to="/search" className="mobile-drawer-link">
                <span className="mobile-drawer-link-left">
                  <Search size={18} aria-hidden="true" />
                  Explore Books
                </span>
              </NavLink>
              <NavLink to="/reading-list" className="mobile-drawer-link">
                <span className="mobile-drawer-link-left">
                  <Bookmark size={18} aria-hidden="true" />
                  My Reading List
                </span>
                {count > 0 ? <span className="nav-badge">{count}</span> : null}
              </NavLink>
            </nav>

            <div className="mobile-drawer-footer">
              Powered by Open Library. Saved books persist privately in your browser.
            </div>
          </aside>
        </>
      ) : null}
    </>
  );
}
