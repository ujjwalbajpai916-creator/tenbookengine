import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ToastContainer from './components/ToastContainer';
import Home from './pages/Home';
import Search from './pages/Search';
import BookDetails from './pages/BookDetails';
import ReadingList from './pages/ReadingList';
import NotFound from './pages/NotFound';

const ROUTE_META = {
  '/': {
    title: 'TEN Book Engine — Discover Your Next Favourite Book',
    description:
      'Discover, search, and save books from Open Library. Browse trending reads, classics, and curated categories with a private browser reading list.',
  },
  '/search': {
    title: 'Explore & Search Books — TEN Book Engine',
    description:
      'Search millions of books by title, author, or ISBN using live Open Library data with filters and pagination.',
  },
  '/reading-list': {
    title: 'My Reading List — TEN Book Engine',
    description:
      'Manage your personal reading list saved privately in your browser using LocalStorage.',
  },
};

function RouteEffects() {
  const { pathname, hash, search } = useLocation();

  useEffect(() => {
    const meta = ROUTE_META[pathname];
    if (meta) {
      document.title = meta.title;
      const descEl = document.querySelector('meta[name="description"]');
      if (descEl) descEl.setAttribute('content', meta.description);
    } else if (pathname.startsWith('/book/')) {
      document.title = 'Book Details — TEN Book Engine';
    } else {
      document.title = 'Page Not Found — TEN Book Engine';
    }
  }, [pathname]);

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash, search]);

  return null;
}

export default function App() {
  return (
    <div className="app-shell">
      <RouteEffects />
      <Navbar />

      <main id="main-content" className="main-content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<Search />} />
          <Route path="/book/:workId" element={<BookDetails />} />
          <Route path="/reading-list" element={<ReadingList />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <Footer />
      <ToastContainer />
    </div>
  );
}
