import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Film, Heart, Star } from "lucide-react";
import { getFavorites } from "../services/favorites";
import { getMovieDetail } from "../services/movies";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

function Favorites() {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const { token, user } = useAuth();
  const { t, tmdbLang, formatDate } = useLanguage();
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) {
      navigate("/");
      return undefined;
    }

    let ignore = false;
    const fetchFavorites = async () => {
      setLoading(true);
      try {
        const data = await getFavorites(token);
        if (data?.favorites?.length > 0) {
          const moviePromises = data.favorites.map((id) =>
            getMovieDetail(id, tmdbLang),
          );
          const moviesData = await Promise.all(moviePromises);
          const validMovies = moviesData.filter((m) => m && m.id);
          if (!ignore) {
            setMovies(validMovies);
          }
        } else if (!ignore) {
          setMovies([]);
        }
      } catch (error) {
        console.error("Error fetching favorites:", error);
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchFavorites();
    return () => {
      ignore = true;
    };
  }, [token, navigate, tmdbLang]);

  const renderMovieCard = (movie) => {
    const releaseDate = movie.release_date
      ? formatDate(movie.release_date)
      : t("common.updating");

    return (
      <Link
        key={movie._id || movie.id}
        to={`/movie/${movie._id || movie.id}`}
        className="group relative block overflow-hidden rounded-xl border border-[#2B3444] bg-[#171D29] shadow-lg transition-all duration-300 hover:-translate-y-1.5 hover:border-[#F6C453]/60"
      >
        <div className="relative aspect-[2/3] overflow-hidden bg-[#0D1017]">
          <img
            src={
              movie.poster_path
                ? `${import.meta.env.VITE_IMG_URL || "https://image.tmdb.org/t/p/w500"}${movie.poster_path}`
                : "https://via.placeholder.com/300x450?text=No+Image"
            }
            alt={movie.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D1017] via-transparent to-transparent opacity-60" />

          {movie.vote_average > 0 && (
            <div className="absolute right-3 top-3 z-10 flex items-center gap-1 rounded-full border border-white/10 bg-[#0D1017]/80 px-2 py-0.5 text-xs backdrop-blur-md">
              <Star className="h-3 w-3 fill-[#F6C453] text-[#F6C453]" />
              <span className="font-semibold tabular-nums text-white">
                {movie.vote_average.toFixed(1)}
              </span>
            </div>
          )}

          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/65 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            <span className="rounded-full bg-[#F6C453] px-5 py-2 text-xs font-bold uppercase tracking-wide text-[#0D1017]">
              {t("favorites.viewDetails")}
            </span>
          </div>
        </div>

        <div className="p-4">
          <h3 className="mb-2 line-clamp-2 min-h-[2.5rem] text-sm font-bold text-white transition-colors group-hover:text-[#F6C453]">
            {movie.title}
          </h3>

          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>{releaseDate}</span>
            {movie.runtime > 0 ? (
              <span>{t("common.minutesOnly", { mins: movie.runtime })}</span>
            ) : (
              <span className="font-semibold text-[#F6C453]">
                {t("common.detailsArrow")}
              </span>
            )}
          </div>
        </div>
      </Link>
    );
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center pt-24">
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-2 border-[#F6C453] border-t-transparent" />
          <p className="text-sm text-white/70">{t("favorites.loading")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen px-4 pb-16 pt-24 text-white sm:px-6">
      <div className="mx-auto max-w-7xl space-y-8">
        <header className="rounded-3xl border border-[#2B3444] bg-[#171D29] p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#F6C453]">
            {t("favorites.kicker")}
          </p>
          <h1 className="mt-2 text-2xl font-bold sm:text-4xl">
            {t("favorites.title")}
          </h1>
          <p className="mt-2 text-sm text-white/65">
            {t("favorites.subtitlePrefix")}{" "}
            {user?.fullName || t("favorites.subtitleDefaultUser")}{" "}
            {t("favorites.subtitleSuffix")}
          </p>
        </header>

        {movies.length === 0 ? (
          <div className="rounded-3xl border border-[#2B3444] bg-[#171D29] p-12 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] text-[#F6C453] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
              <Heart className="h-7 w-7" />
            </div>
            <h2 className="text-xl font-bold text-white sm:text-2xl">
              {t("favorites.emptyTitle")}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-white/65">
              {t("favorites.emptyDesc")}
            </p>
            <Link
              to="/movie"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#F6C453] px-6 py-3 text-sm font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e]"
            >
              <Film className="h-4 w-4" />
              <span>{t("favorites.exploreBtn")}</span>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 md:grid-cols-4 lg:grid-cols-5">
            {movies.map((movie) => renderMovieCard(movie))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Favorites;
