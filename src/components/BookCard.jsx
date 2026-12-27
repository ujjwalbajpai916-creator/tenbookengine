import { Link } from 'react-router-dom';
import { Bookmark, BookmarkCheck, Star, Calendar } from 'lucide-react';
import CoverImage from './CoverImage';
import { useReadingList } from '../context/ReadingListContext';

export default function BookCard({ book }) {
  const { isInReadingList, toggleBook } = useReadingList();
  const saved = isInReadingList(book.id);

  const handleToggleSave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleBook(book);
  };

  return (
    <article className="book-card">
      <div className="book-cover-frame">
        <Link
          to={`/book/${book.id}`}
          state={{ book }}
          aria-label={`View details for ${book.title} by ${book.authorText}`}
          style={{ display: 'block', width: '100%', height: '100%' }}
        >
          <CoverImage
            coverId={book.coverId}
            title={book.title}
            author={book.authorText}
            size="M"
          />
        </Link>

        <button
          type="button"
          className={`book-save-fab ${saved ? 'is-saved' : ''}`}
          onClick={handleToggleSave}
          aria-label={
            saved
              ? `Remove ${book.title} from reading list`
              : `Save ${book.title} to reading list`
          }
          aria-pressed={saved}
          title={saved ? 'Saved in Reading List' : 'Add to Reading List'}
        >
          {saved ? <BookmarkCheck size={17} /> : <Bookmark size={17} />}
        </button>

        {book.rating ? (
          <span className="book-rating-pill" aria-label={`Rated ${book.rating} out of 5`}>
            <Star size={12} fill="#fbbf24" color="#fbbf24" aria-hidden="true" />
            {book.rating}
          </span>
        ) : null}
      </div>

      <Link to={`/book/${book.id}`} state={{ book }} className="book-card-body">
        <h3 className="book-card-title">{book.title}</h3>
        <p className="book-card-author">{book.authorText}</p>
        <div className="book-card-footer">
          <span className="book-card-year">
            <Calendar size={12} aria-hidden="true" />
            {book.year || 'N/A'}
          </span>
          <span className="book-card-cta">Details →</span>
        </div>
      </Link>
    </article>
  );
}
