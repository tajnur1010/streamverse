import BrowsePage from './BrowsePage.jsx';

export default function Anime() {
  return (
    <BrowsePage
      title="Anime"
      subtitle="Movies and series from the world of anime. Filter by type, year, language and rating."
      fixedGenre="anime"
      showTypeFilter
    />
  );
}
