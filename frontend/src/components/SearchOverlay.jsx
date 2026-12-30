import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { searchMovies } from "../utils/searchMovies";
import { useLanguage } from "../context/LanguageContext";

function SearchOverlay({ onClose }) {
  const [query, setQuery] = useState("");
  const [movies, setMovies] = useState([]);
  const navigate = useNavigate();
  const { t, tmdbLang, formatDate } = useLanguage();

  useEffect(() => {
    const fetchMovies = async () => {
      if (query.length < 2) {
        setMovies([]);
        return;
      }

      const results = await searchMovies(query, tmdbLang);
      setMovies(results);
    };

    const debounce = setTimeout(fetchMovies, 400);

    return () => clearTimeout(debounce);
  }, [query, tmdbLang]);

  return (
    <div className="fixed inset-0 z-50 bg-black/90 p-10 text-white">
      {/* INPUT */}
      <div className="mx-auto mb-10 flex max-w-5xl items-center gap-3">
        <input
          autoFocus
          placeholder={t("searchOverlay.placeholder")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full border-b border-gray-600 bg-transparent pb-2 text-2xl outline-none"
        />

        <button
          type="button"
          onClick={onClose}
          aria-label={t("searchOverlay.closeAria")}
          className="rounded-lg p-1.5 text-white/80 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-7 w-7" />
        </button>
      </div>

      {/* RESULT */}
      <div className="mx-auto max-w-5xl">
        <p className="mb-4 text-gray-400">{t("searchOverlay.listHeading")}</p>

        {movies.map((movie) => {
          const isUpcoming = new Date(movie.release_date) > new Date();

          return (
            <div
              key={movie.id}
              onClick={() => {
                navigate(`/movie/${movie.id}`);
                onClose();
              }}
              className="flex cursor-pointer items-center gap-4 rounded px-3 py-3 hover:bg-gray-800"
            >
              <img
                src={
                  movie.poster_path
                    ? `https://image.tmdb.org/t/p/w200${movie.poster_path}`
                    : "https://via.placeholder.com/100"
                }
                alt={movie.title}
                className="w-14 rounded"
              />

              <div>
                <p className="flex items-center gap-2 font-semibold">
                  {movie.title}

                  {isUpcoming && (
                    <span className="rounded bg-yellow-500 px-2 py-1 text-xs text-black">
                      {t("common.upcoming")}
                    </span>
                  )}
                </p>

                <p className="text-sm text-gray-400">
                  {formatDate(movie.release_date)}
                </p>
              </div>
            </div>
          );
        })}

        {movies.length === 0 && query.length >= 2 && (
          <p className="mt-10 text-center text-gray-400">
            {t("searchOverlay.noResults")}
          </p>
        )}
      </div>
    </div>
  );
}

export default SearchOverlay;
