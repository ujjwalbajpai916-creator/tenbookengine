import { Link } from 'react-router-dom';
import { Home, Compass } from 'lucide-react';
import SearchBar from '../components/SearchBar';

export default function NotFound() {
  return (
    <div className="page-transition container not-found-page">
      <div className="state-card" style={{ borderStyle: 'solid', maxWidth: '640px' }}>
        <div className="not-found-code" aria-hidden="true">
          404
        </div>
        <h1 className="state-title" style={{ fontSize: '1.85rem' }}>
          This chapter seems to be missing
        </h1>
        <p className="state-text">
          The page you’re looking for doesn’t exist or may have moved. Try searching for a book
          below or head back to the library.
        </p>

        <div style={{ width: '100%', maxWidth: '460px', marginBottom: '24px', textAlign: 'left' }}>
          <SearchBar
            placeholder="Search by title, author, or ISBN..."
            label="Search books from 404 page"
          />
        </div>

        <div className="state-actions">
          <Link to="/" className="btn btn-primary">
            <Home size={16} aria-hidden="true" />
            Back to Home
          </Link>
          <Link to="/search" className="btn btn-secondary">
            <Compass size={16} aria-hidden="true" />
            Explore Books
          </Link>
        </div>
      </div>
    </div>
  );
}
