import { useState, useEffect, useRef, useId } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, ArrowRight, BookOpen } from 'lucide-react';
import { getSearchSuggestions, getCoverUrl } from '../services/openLibrary';

export default function SearchBar({
  initialValue = '',
  onSearch,
  placeholder = 'Search by title, author, or ISBN...',
  variant = 'default',
  label = 'Search books',
  autoFocus = false,
  showSuggestions = true,
}) {
  const [value, setValue] = useState(initialValue);
  const [suggestions, setSuggestions] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const navigate = useNavigate();
  const wrapperRef = useRef(null);
  const inputRef = useRef(null);
  const suppressNextFetchRef = useRef(false);
  const inputId = useId();
  const listboxId = useId();

  useEffect(() => {
    setValue(initialValue);
  }, [initialValue]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!showSuggestions) return;
    const trimmed = value.trim();

    if (suppressNextFetchRef.current) {
      suppressNextFetchRef.current = false;
      return;
    }

    if (trimmed.length < 2) {
      setSuggestions([]);
      setIsOpen(false);
      setIsLoading(false);
      setActiveIndex(-1);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const items = await getSearchSuggestions(trimmed, controller.signal);
        setSuggestions(items);
        setActiveIndex(-1);
        setIsOpen(true);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setSuggestions([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value, showSuggestions]);

  const executeSearch = (rawQuery) => {
    const trimmed = (rawQuery ?? value).trim();
    setIsOpen(false);
    setActiveIndex(-1);
    if (!trimmed) {
      inputRef.current?.focus();
      return;
    }
    if (onSearch) {
      onSearch(trimmed);
    } else {
      navigate(`/search?q=${encodeURIComponent(trimmed)}`);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (activeIndex >= 0 && suggestions[activeIndex]) {
      handleSelectSuggestion(suggestions[activeIndex]);
      return;
    }
    executeSearch(value);
  };

  const handleSelectSuggestion = (book) => {
    suppressNextFetchRef.current = true;
    setIsOpen(false);
    setActiveIndex(-1);
    setValue(book.title);
    navigate(`/book/${book.id}`, { state: { book } });
  };

  const handleClear = () => {
    setValue('');
    setSuggestions([]);
    setIsOpen(false);
    setActiveIndex(-1);
    if (onSearch) {
      onSearch('');
    }
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (!isOpen || suggestions.length === 0) {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1 < suggestions.length ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 >= 0 ? prev - 1 : suggestions.length - 1));
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  };

  const showDropdown =
    showSuggestions && isOpen && value.trim().length >= 2 && (isLoading || suggestions.length > 0);

  return (
    <div className="search-bar-wrapper" ref={wrapperRef}>
      <form
        className={`search-bar ${variant === 'hero' ? 'is-hero' : ''}`}
        onSubmit={handleSubmit}
        role="search"
      >
        <label htmlFor={inputId} className="sr-only">
          {label}
        </label>
        <Search className="search-bar-icon" size={variant === 'hero' ? 21 : 19} aria-hidden="true" />
        <input
          ref={inputRef}
          id={inputId}
          type="search"
          className="search-bar-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onFocus={() => {
            if (showSuggestions && suggestions.length > 0 && value.trim().length >= 2) {
              setIsOpen(true);
            }
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoFocus={autoFocus}
          autoComplete="off"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showDropdown}
          aria-controls={showDropdown ? listboxId : undefined}
          aria-activedescendant={
            showDropdown && activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined
          }
        />
        {value ? (
          <button
            type="button"
            className="search-clear-btn"
            onClick={handleClear}
            aria-label="Clear search query"
          >
            <X size={16} aria-hidden="true" />
          </button>
        ) : null}
        <button type="submit" className="btn btn-primary search-submit-btn">
          <Search size={17} aria-hidden="true" />
          <span className="search-submit-label">Search</span>
        </button>
      </form>

      {showDropdown ? (
        <div className="suggestions-dropdown" id={listboxId} role="listbox" aria-label="Book suggestions">
          <div className="suggestions-header">
            <span>{isLoading ? 'Searching Open Library…' : 'Top Matches'}</span>
            <span>Enter to search all</span>
          </div>

          {isLoading && suggestions.length === 0 ? (
            <div className="suggestions-status">
              <div className="spinner spinner-sm" aria-hidden="true" />
              <span>Finding books matching “{value.trim()}”…</span>
            </div>
          ) : (
            <>
              {suggestions.map((book, idx) => {
                const thumbUrl = getCoverUrl(book.coverId, 'S');
                return (
                  <button
                    key={book.id}
                    id={`${listboxId}-opt-${idx}`}
                    type="button"
                    role="option"
                    aria-selected={idx === activeIndex}
                    className={`suggestion-item ${idx === activeIndex ? 'is-active' : ''}`}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => handleSelectSuggestion(book)}
                  >
                    {thumbUrl ? (
                      <img
                        src={thumbUrl}
                        alt=""
                        className="suggestion-thumb"
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      <span className="suggestion-thumb-fallback" aria-hidden="true">
                        <BookOpen size={15} />
                      </span>
                    )}
                    <div className="suggestion-meta">
                      <div className="suggestion-title">{book.title}</div>
                      <div className="suggestion-sub">
                        {book.authorText}
                        {book.year ? ` · ${book.year}` : ''}
                      </div>
                    </div>
                    <ArrowRight size={15} color="var(--text-muted)" aria-hidden="true" />
                  </button>
                );
              })}

              <button
                type="button"
                className="suggestions-footer-btn"
                onClick={() => executeSearch(value)}
              >
                See all results for “{value.trim()}”
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
