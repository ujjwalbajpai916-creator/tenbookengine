import { AlertCircle, RefreshCw } from 'lucide-react';

export default function Loader({ label = 'Loading books...', compact = false }) {
  return (
    <div className="loader-wrap" role="status" aria-live="polite" style={compact ? { padding: '20px' } : undefined}>
      <div className={`spinner ${compact ? 'spinner-sm' : ''}`} aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function BookSkeleton() {
  return (
    <div className="skeleton-card" aria-hidden="true">
      <div className="skeleton skeleton-cover" />
      <div className="skeleton skeleton-line w-80" />
      <div className="skeleton skeleton-line w-60" />
      <div className="skeleton skeleton-line w-40" />
    </div>
  );
}

export function BookSkeletonGrid({ count = 8 }) {
  return (
    <div className="book-grid" aria-busy="true" aria-label="Loading books">
      {Array.from({ length: count }).map((_, index) => (
        <BookSkeleton key={index} />
      ))}
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', message, onRetry }) {
  return (
    <div className="state-card" role="alert">
      <div className="state-icon is-error" aria-hidden="true">
        <AlertCircle size={28} />
      </div>
      <h2 className="state-title">{title}</h2>
      <p className="state-text">
        {message || 'We could not load data from Open Library right now. Please try again.'}
      </p>
      {onRetry ? (
        <div className="state-actions">
          <button type="button" className="btn btn-primary" onClick={onRetry}>
            <RefreshCw size={16} aria-hidden="true" />
            Try Again
          </button>
        </div>
      ) : null}
    </div>
  );
}
