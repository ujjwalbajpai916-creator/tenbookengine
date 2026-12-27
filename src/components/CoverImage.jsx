import { useState, useEffect } from 'react';
import { getCoverUrl } from '../services/openLibrary';

const FALLBACK_PALETTES = [
  ['#0f1f33', '#0d7c5f'],
  ['#162a42', '#1d4e89'],
  ['#1f2937', '#0f766e'],
  ['#252340', '#4f46e5'],
  ['#2b2024', '#8c3b3b'],
  ['#1c312b', '#2f6158'],
  ['#2d2417', '#8a5a2b'],
  ['#17253a', '#35607a'],
];

function pickPalette(seedText = '') {
  let hash = 0;
  for (let i = 0; i < seedText.length; i += 1) {
    hash = (hash * 31 + seedText.charCodeAt(i)) % 2147483647;
  }
  return FALLBACK_PALETTES[Math.abs(hash) % FALLBACK_PALETTES.length];
}

export default function CoverImage({
  coverId,
  title,
  author,
  size = 'M',
  className = 'book-cover-img',
  largeFallback = false,
  loading = 'lazy',
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [coverId]);

  const src = coverId && !failed ? getCoverUrl(coverId, size) : null;

  if (!src) {
    const [colorA, colorB] = pickPalette(title || 'TEN');
    return (
      <div
        className={`cover-fallback ${largeFallback ? 'is-large' : ''}`}
        style={{ '--fallback-a': colorA, '--fallback-b': colorB }}
        role="img"
        aria-label={`Cover placeholder for ${title || 'Untitled book'}`}
      >
        <span className="cover-fallback-badge">TEN Library</span>
        <span className="cover-fallback-title">{title || 'Untitled Work'}</span>
        <span className="cover-fallback-author">{author || 'Unknown Author'}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`Cover of ${title || 'book'}${author ? ` by ${author}` : ''}`}
      className={className}
      loading={loading}
      decoding="async"
      onError={() => setFailed(true)}
      onLoad={(e) => {
        // Open Library returns a 1x1 transparent GIF when no cover is available
        if (e.currentTarget.naturalWidth < 10 || e.currentTarget.naturalHeight < 10) {
          setFailed(true);
        }
      }}
    />
  );
}
