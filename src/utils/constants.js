// Static option lists used across filters, forms and the seed data.

export const GENRES = [
  { id: 'action', name: 'Action' },
  { id: 'adventure', name: 'Adventure' },
  { id: 'animation', name: 'Animation' },
  { id: 'anime', name: 'Anime' },
  { id: 'biography', name: 'Biography' },
  { id: 'comedy', name: 'Comedy' },
  { id: 'crime', name: 'Crime' },
  { id: 'documentary', name: 'Documentary' },
  { id: 'drama', name: 'Drama' },
  { id: 'family', name: 'Family' },
  { id: 'fantasy', name: 'Fantasy' },
  { id: 'history', name: 'History' },
  { id: 'horror', name: 'Horror' },
  { id: 'music', name: 'Music' },
  { id: 'musical', name: 'Musical' },
  { id: 'mystery', name: 'Mystery' },
  { id: 'romance', name: 'Romance' },
  { id: 'scifi', name: 'Sci-Fi' },
  { id: 'sport', name: 'Sport' },
  { id: 'thriller', name: 'Thriller' },
  { id: 'war', name: 'War' },
  { id: 'western', name: 'Western' },
];

export const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'hi', name: 'Hindi' },
  { code: 'bn', name: 'Bengali' },
  { code: 'ta', name: 'Tamil' },
  { code: 'te', name: 'Telugu' },
  { code: 'ml', name: 'Malayalam' },
  { code: 'kn', name: 'Kannada' },
  { code: 'pa', name: 'Punjabi' },
  { code: 'mr', name: 'Marathi' },
  { code: 'ko', name: 'Korean' },
  { code: 'ja', name: 'Japanese' },
  { code: 'zh', name: 'Chinese' },
  { code: 'tr', name: 'Turkish' },
  { code: 'es', name: 'Spanish' },
  { code: 'fr', name: 'French' },
  { code: 'de', name: 'German' },
  { code: 'ar', name: 'Arabic' },
];

// Movie "industries" are a curated, viewer-friendly framing on top of the
// existing `language` field — no separate DB column needed. Selecting an
// industry filters by its language code, so this reuses all existing data.
export const INDUSTRIES = [
  { id: 'hollywood', name: 'Hollywood', language: 'en' },
  { id: 'bollywood', name: 'Bollywood', language: 'hi' },
  { id: 'bangla', name: 'Bangla', language: 'bn' },
  { id: 'tamil', name: 'Tamil', language: 'ta' },
  { id: 'telugu', name: 'Telugu', language: 'te' },
  { id: 'malayalam', name: 'Malayalam', language: 'ml' },
  { id: 'kannada', name: 'Kannada', language: 'kn' },
  { id: 'punjabi', name: 'Punjabi', language: 'pa' },
  { id: 'marathi', name: 'Marathi', language: 'mr' },
  { id: 'korean', name: 'Korean', language: 'ko' },
  { id: 'japanese', name: 'Japanese', language: 'ja' },
  { id: 'chinese', name: 'Chinese', language: 'zh' },
  { id: 'turkish', name: 'Turkish', language: 'tr' },
];

export const CONTENT_TYPES = [
  { id: 'movie', name: 'Movie' },
  { id: 'series', name: 'TV Series' },
];

// Video quality tiers (shared by the admin form and the filter bar).
export const QUALITIES = ['SD', 'HD', 'FHD', '4K'];

export const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

// Year range for filter dropdowns.
export const MIN_YEAR = 1970;
export const MAX_YEAR = new Date().getFullYear();

export const genreName = (id) => GENRES.find((g) => g.id === id)?.name ?? id;
export const languageName = (code) =>
  LANGUAGES.find((l) => l.code === code)?.name ?? code;

export const industryName = (id) => INDUSTRIES.find((i) => i.id === id)?.name ?? id;
// Resolve an industry id to the language code it filters by.
export const industryLanguage = (id) =>
  INDUSTRIES.find((i) => i.id === id)?.language ?? undefined;
