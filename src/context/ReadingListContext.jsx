import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';

const STORAGE_KEY = 'ten_book_engine_reading_list';
const ReadingListContext = createContext(null);

export const READING_STATUSES = [
  { value: 'want', label: 'Want to Read' },
  { value: 'reading', label: 'Reading' },
  { value: 'finished', label: 'Finished' },
];

function loadSavedBooks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item && typeof item.id === 'string' && item.title);
  } catch {
    return [];
  }
}

export function ReadingListProvider({ children }) {
  const [books, setBooks] = useState(loadSavedBooks);
  const [toasts, setToasts] = useState([]);
  const toastIdRef = useRef(0);
  const timersRef = useRef(new Map());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }, [books]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timerId) => clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  const dismissToast = useCallback((id) => {
    const existing = timersRef.current.get(id);
    if (existing) {
      clearTimeout(existing);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'success') => {
      const id = ++toastIdRef.current;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      const timerId = setTimeout(() => {
        dismissToast(id);
      }, 3600);
      timersRef.current.set(id, timerId);
    },
    [dismissToast]
  );

  const isInReadingList = useCallback(
    (bookId) => books.some((item) => item.id === bookId),
    [books]
  );

  const addBook = useCallback(
    (book) => {
      if (!book || !book.id) return false;
      const alreadyExists = books.some((item) => item.id === book.id);
      if (alreadyExists) {
        showToast(`"${book.title}" is already in your reading list.`, 'info');
        return false;
      }

      const entry = {
        id: book.id,
        workKey: book.workKey || `/works/${book.id}`,
        title: book.title || 'Untitled Work',
        authors: Array.isArray(book.authors) ? book.authors : [],
        authorText: book.authorText || 'Unknown Author',
        year: book.year || null,
        coverId: book.coverId || null,
        isbn: book.isbn || null,
        publisher: book.publisher || null,
        subjects: Array.isArray(book.subjects) ? book.subjects.slice(0, 6) : [],
        status: 'want',
        addedAt: new Date().toISOString(),
      };

      setBooks((prev) => {
        if (prev.some((item) => item.id === book.id)) return prev;
        return [entry, ...prev];
      });
      showToast(`Added "${book.title}" to your reading list.`, 'success');
      return true;
    },
    [books, showToast]
  );

  const removeBook = useCallback(
    (bookId) => {
      const target = books.find((item) => item.id === bookId);
      if (!target) return;
      setBooks((prev) => prev.filter((item) => item.id !== bookId));
      showToast(`Removed "${target.title}" from your reading list.`, 'neutral');
    },
    [books, showToast]
  );

  const toggleBook = useCallback(
    (book) => {
      if (!book || !book.id) return;
      if (isInReadingList(book.id)) {
        removeBook(book.id);
      } else {
        addBook(book);
      }
    },
    [isInReadingList, addBook, removeBook]
  );

  const updateBookStatus = useCallback(
    (bookId, status) => {
      const label = READING_STATUSES.find((s) => s.value === status)?.label || status;
      setBooks((prev) =>
        prev.map((item) => (item.id === bookId ? { ...item, status } : item))
      );
      showToast(`Marked as "${label}".`, 'info');
    },
    [showToast]
  );

  const clearReadingList = useCallback(() => {
    setBooks([]);
    showToast('Your reading list has been cleared.', 'neutral');
  }, [showToast]);

  return (
    <ReadingListContext.Provider
      value={{
        books,
        count: books.length,
        toasts,
        isInReadingList,
        addBook,
        removeBook,
        toggleBook,
        updateBookStatus,
        clearReadingList,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </ReadingListContext.Provider>
  );
}

export function useReadingList() {
  const ctx = useContext(ReadingListContext);
  if (!ctx) {
    throw new Error('useReadingList must be used within a ReadingListProvider');
  }
  return ctx;
}
