import { useState } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";

function MovieList({ movies = [] }) {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("az");
  const { t, locale } = useLanguage();

  let filteredMovies = movies.filter((movie) =>
    movie.title?.toLowerCase().includes(search.toLowerCase()),
  );

  if (sort === "az") {
    filteredMovies.sort((a, b) => a.title.localeCompare(b.title, locale));
  } else {
    filteredMovies.sort((a, b) => b.title.localeCompare(a.title, locale));
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-10 text-white">
      <h2 className="mb-6 text-3xl font-bold text-red-500">
        {t("movieList.title")}
      </h2>

      <div className="mb-8 flex flex-col gap-4 md:flex-row">
        <input
          type="text"
          placeholder={t("movieList.searchPlaceholder")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-xl px-5 py-3 text-black shadow-lg focus:ring-2 focus:ring-red-500 md:w-80"
        />

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="rounded-xl px-5 py-3 text-black shadow-lg focus:ring-2 focus:ring-red-500"
        >
          <option value="az">{t("movieList.sortAZ")}</option>
          <option value="za">{t("movieList.sortZA")}</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-6 md:grid-cols-5">
        {filteredMovies.map((movie) => (
          <Link to={`/movie/${movie.id}`} key={movie.id}>
            <div className="rounded-lg bg-gray-800 p-3 shadow-md transition hover:scale-105 hover:shadow-red-500/40">
              <img
                src={`${import.meta.env.VITE_IMG_URL}${movie.poster_path}`}
                alt={movie.title}
                className="mb-2 rounded"
              />
              <h3 className="text-center text-sm font-semibold">
                {movie.title}
              </h3>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default MovieList;
