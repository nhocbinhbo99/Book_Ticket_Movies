const API_KEY = import.meta.env.VITE_API_KEY;
const BASE_URL = "https://api.themoviedb.org/3";
const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
const API_URL = API_BASE ? `${API_BASE}/api` : "/api";

function resolveTmdbLang(tmdbLang = "vi-VN") {
  return tmdbLang === "en-US" ? "en-US" : "vi-VN";
}

export const getPopularMovies = async (tmdbLang = "vi-VN") => {
  const lang = resolveTmdbLang(tmdbLang);
  const res = await fetch(
    `${BASE_URL}/movie/popular?api_key=${API_KEY}&language=${lang}`,
  );

  const data = await res.json();
  return data.results || [];
};

// Now showing movies
export const getNowPlayingMovies = async (page = 1, tmdbLang = "vi-VN") => {
  const lang = resolveTmdbLang(tmdbLang);
  const res = await fetch(
    `${BASE_URL}/movie/now_playing?api_key=${API_KEY}&language=${lang}&region=VN&page=${page}`,
  );

  const data = await res.json();
  return data.results || [];
};

// Upcoming movies
export const getUpcomingMovies = async (page = 1, tmdbLang = "vi-VN") => {
  const lang = resolveTmdbLang(tmdbLang);
  const res = await fetch(
    `${BASE_URL}/movie/upcoming?api_key=${API_KEY}&language=${lang}&region=VN&page=${page}`,
  );

  const data = await res.json();
  return data.results || [];
};

// Top rated movies
export const getTopRatedMovies = async (page = 1, tmdbLang = "vi-VN") => {
  const lang = resolveTmdbLang(tmdbLang);
  const res = await fetch(
    `${BASE_URL}/movie/top_rated?api_key=${API_KEY}&language=${lang}&page=${page}`,
  );

  const data = await res.json();
  return data.results || [];
};

export const getBannerMovies = async (tmdbLang = "vi-VN") => {
  const lang = resolveTmdbLang(tmdbLang);
  const res = await fetch(
    `${BASE_URL}/movie/now_playing?api_key=${API_KEY}&language=${lang}&region=VN&page=1`,
  );

  const data = await res.json();
  return (data.results || []).slice(0, 3);
};

export const getMovieDetail = async (movieId, tmdbLang = "vi-VN") => {
  const lang = resolveTmdbLang(tmdbLang);
  const res = await fetch(
    `${BASE_URL}/movie/${movieId}?api_key=${API_KEY}&language=${lang}`,
  );
  const data = await res.json();

  if (data && !data.overview && lang !== "vi-VN") {
    try {
      const fallbackRes = await fetch(
        `${BASE_URL}/movie/${movieId}?api_key=${API_KEY}&language=vi-VN`,
      );
      const fallbackData = await fallbackRes.json();
      if (fallbackData?.overview) {
        return {
          ...data,
          overview: fallbackData.overview,
        };
      }
    } catch {
      // Keep primary TMDB payload if fallback fails
    }
  }

  return data;
};

// Local movies seeded in backend
export const getLocalMovies = async () => {
  try {
    const res = await fetch(`${API_URL}/movies`);
    const data = await res.json();
    return data;
  } catch (err) {
    console.error("Failed to fetch local movies:", err);
    return [];
  }
};

export const getMovieTrailer = async (movieId, tmdbLang = "vi-VN") => {
  const lang = resolveTmdbLang(tmdbLang);
  const res = await fetch(
    `${BASE_URL}/movie/${movieId}/videos?api_key=${API_KEY}&language=${lang}`,
  );

  const data = await res.json();
  const findTrailer = (list = []) =>
    list.find((video) => video.type === "Trailer" && video.site === "YouTube") ||
    list.find((video) => video.site === "YouTube");

  let trailer = findTrailer(data.results);
  if (!trailer) {
    const fallbackRes = await fetch(
      `${BASE_URL}/movie/${movieId}/videos?api_key=${API_KEY}`,
    );
    const fallbackData = await fallbackRes.json();
    trailer = findTrailer(fallbackData.results);
  }

  return trailer || null;
};

export const getMovieCredits = async (movieId, tmdbLang = "vi-VN") => {
  const lang = resolveTmdbLang(tmdbLang);
  const res = await fetch(
    `${BASE_URL}/movie/${movieId}/credits?api_key=${API_KEY}&language=${lang}`,
  );
  const data = await res.json();
  return data;
};
