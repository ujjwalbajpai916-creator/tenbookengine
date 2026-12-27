import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, X, Send, Mail } from 'lucide-react';
import { CATEGORIES } from '../services/openLibrary';
import { useReadingList } from '../context/ReadingListContext';

export default function Footer() {
  const [contactOpen, setContactOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [errors, setErrors] = useState({});
  const { showToast } = useReadingList();

  useEffect(() => {
    if (!contactOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setContactOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [contactOpen]);

  const handleContactSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = 'Please enter your name.';
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (form.message.trim().length < 10) {
      nextErrors.message = 'Please enter a message of at least 10 characters.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setForm({ name: '', email: '', message: '' });
    setContactOpen(false);
    showToast('Thanks for reaching out! Your message has been noted.', 'success');
  };

  return (
    <>
      <footer className="footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <Link to="/" className="brand-logo" aria-label="TEN Book Engine Home">
                <span className="brand-mark" aria-hidden="true">
                  <BookOpen size={20} strokeWidth={2.2} />
                </span>
                <span className="brand-wordmark">
                  <span className="brand-name">TEN Book Engine</span>
                  <span className="brand-tag">Discovery Library</span>
                </span>
              </Link>
              <p className="footer-brand-text">
                A modern, ad-free book discovery platform built for curious readers. Search
                millions of titles, explore rich edition details, and curate your personal reading
                list right in the browser.
              </p>
            </div>

            <div>
              <h3 className="footer-heading">Platform</h3>
              <ul className="footer-links">
                <li>
                  <Link to="/" className="footer-link">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/search" className="footer-link">
                    Explore &amp; Search
                  </Link>
                </li>
                <li>
                  <Link to="/reading-list" className="footer-link">
                    My Reading List
                  </Link>
                </li>
                <li>
                  <Link to="/#about" className="footer-link">
                    About TEN Book Engine
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="footer-heading">Categories</h3>
              <ul className="footer-links">
                {CATEGORIES.slice(0, 5).map((cat) => (
                  <li key={cat.slug}>
                    <Link
                      to={`/search?subject=${encodeURIComponent(cat.slug)}`}
                      className="footer-link"
                    >
                      {cat.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="footer-heading">Resources</h3>
              <ul className="footer-links">
                <li>
                  <button
                    type="button"
                    className="footer-link"
                    onClick={() => setContactOpen(true)}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  >
                    <Mail size={14} aria-hidden="true" />
                    Contact Us
                  </button>
                </li>
                <li>
                  <a
                    href="https://openlibrary.org"
                    target="_blank"
                    rel="noreferrer"
                    className="footer-link"
                  >
                    Open Library Catalog
                  </a>
                </li>
                <li>
                  <a
                    href="https://openlibrary.org/developers/api"
                    target="_blank"
                    rel="noreferrer"
                    className="footer-link"
                  >
                    Open Library API Docs
                  </a>
                </li>
                <li>
                  <Link to="/search?sort=rating&subject=classics" className="footer-link">
                    Top Rated Classics
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} TEN Book Engine. All rights reserved.</span>
            <span>
              Book data &amp; covers generously provided by{' '}
              <a
                href="https://openlibrary.org"
                target="_blank"
                rel="noreferrer"
                className="footer-attribution-link"
              >
                Open Library
              </a>
              .
            </span>
          </div>
        </div>
      </footer>

      {contactOpen ? (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setContactOpen(false);
          }}
        >
          <div className="modal-card">
            <div className="modal-header">
              <div>
                <h2 id="contact-modal-title" className="modal-title">
                  Contact TEN Book Engine
                </h2>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                  Share feedback, report a book issue, or suggest a feature.
                </p>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setContactOpen(false)}
                aria-label="Close contact dialog"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleContactSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="contact-name" className="form-label">
                  Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Your name"
                />
                {errors.name ? <span className="form-error">{errors.name}</span> : null}
              </div>

              <div className="form-group">
                <label htmlFor="contact-email" className="form-label">
                  Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  className="form-input"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="you@example.com"
                />
                {errors.email ? <span className="form-error">{errors.email}</span> : null}
              </div>

              <div className="form-group">
                <label htmlFor="contact-message" className="form-label">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  className="form-textarea"
                  value={form.message}
                  onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                  placeholder="Tell us what you think or how we can help..."
                />
                {errors.message ? <span className="form-error">{errors.message}</span> : null}
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setContactOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  <Send size={15} aria-hidden="true" />
                  Send Message
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
