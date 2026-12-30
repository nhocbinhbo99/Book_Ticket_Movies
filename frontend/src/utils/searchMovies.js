const API_KEY = import.meta.env.VITE_API_KEY;

export const searchMovies = async (query, tmdbLang = "vi-VN") => {
  if (!query) return [];

  const lang = tmdbLang === "en-US" ? "en-US" : "vi-VN";
  const res = await fetch(
    `https://api.themoviedb.org/3/movie/now_playing?api_key=${API_KEY}&language=${lang}&region=VN`,
  );

  const data = await res.json();
  const q = query.toLowerCase();

  const filtered = (data.results || []).filter(
    (movie) =>
      movie.title?.toLowerCase().includes(q) ||
      movie.original_title?.toLowerCase().includes(q),
  );

  return filtered.slice(0, 8);
};
