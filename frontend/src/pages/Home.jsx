import { useEffect, useState } from "react";
import { CalendarClock, Film, Star, Ticket } from "lucide-react";
import Banner from "../components/Banner";
import { getNowPlayingMovies, getUpcomingMovies } from "../services/movies";
import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";

function Home() {
  const [nowPlaying, setNowPlaying] = useState([]);
  const [upcoming, setUpcoming] = useState([]);
  const [loading, setLoading] = useState(true);
  const { t, tmdbLang, formatDate } = useLanguage();

  useEffect(() => {
    let ignore = false;
    const fetchMovies = async () => {
      try {
        const [nowPlayingRes, upcomingRes] = await Promise.all([
          getNowPlayingMovies(1, tmdbLang),
          getUpcomingMovies(1, tmdbLang),
        ]);

        if (!ignore) {
          setNowPlaying((nowPlayingRes || []).slice(0, 5));
          setUpcoming((upcomingRes || []).slice(0, 5));
        }
      } catch (error) {
        console.error("Error fetching movies:", error);
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchMovies();
    return () => {
      ignore = true;
    };
  }, [tmdbLang]);

  const renderMovieCard = (movie, type) => (
    <Link
      key={movie.id}
      to={`/movie/${movie.id}`}
      className="group relative block overflow-hidden rounded-xl border border-[#2B3444] bg-[#171D29] shadow-lg transition-all duration-300 hover:-translate-y-1.5 hover:border-[#F6C453]/60"
    >
      {/* Status Badge */}
      {type === "upcoming" && (
        <div className="absolute left-3 top-3 z-10 rounded-full border border-white/15 bg-[#171D29]/90 px-2.5 py-1 text-[11px] font-semibold text-white">
          {t("common.upcoming")}
        </div>
      )}
      {type === "now" && (
        <div className="absolute left-3 top-3 z-10 rounded-full bg-emerald-600/90 px-2.5 py-1 text-[11px] font-semibold text-white">
          {t("common.nowShowing")}
        </div>
      )}

      {/* Rating */}
      {movie.vote_average > 0 && (
        <div className="absolute right-3 top-3 z-10 flex items-center gap-1 rounded-full border border-white/10 bg-[#0D1017]/80 px-2 py-0.5 text-xs backdrop-blur-md">
          <Star className="h-3 w-3 fill-[#F6C453] text-[#F6C453]" />
          <span className="font-semibold tabular-nums text-white">
            {movie.vote_average.toFixed(1)}
          </span>
        </div>
      )}

      {/* Poster */}
      <div className="relative aspect-[2/3] overflow-hidden bg-[#0D1017]">
        <img
          src={
            movie.poster_path
              ? `${import.meta.env.VITE_IMG_URL}${movie.poster_path}`
              : "https://via.placeholder.com/300x450?text=No+Image"
          }
          alt={movie.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0D1017] via-transparent to-transparent opacity-60" />
      </div>

      {/* Info */}
      <div className="p-4">
        <h3 className="mb-2 line-clamp-2 min-h-[2.5rem] text-sm font-bold text-white transition-colors group-hover:text-[#F6C453]">
          {movie.title}
        </h3>
        <div className="flex items-center justify-between text-xs text-gray-400">
          <span>
            {movie.release_date
              ? formatDate(movie.release_date)
              : t("common.updating")}
          </span>
          <span className="font-semibold text-[#F6C453]">
            {type === "now" ? t("common.bookArrow") : t("common.detailsArrow")}
          </span>
        </div>
      </div>

      {/* Hover overlay (no nested button inside Link) */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/65 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
        <span className="rounded-full bg-[#F6C453] px-5 py-2 text-xs font-bold uppercase tracking-wide text-[#0D1017]">
          {type === "now" ? t("home.ctaShowtimes") : t("home.ctaDetails")}
        </span>
      </div>
    </Link>
  );

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-gray-900 to-black">
        <div className="text-center">
          <div className="mx-auto mb-4 h-16 w-16 animate-spin rounded-full border-b-2 border-t-2 border-yellow-500" />
          <p className="text-lg text-white">{t("home.loading")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Banner />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        {/* NOW SHOWING */}
        <section className="mb-14">
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Film className="h-6 w-6 text-[#F6C453]" />
              <h2 className="text-2xl font-bold text-white md:text-3xl">
                {t("home.nowShowingTitle")}
              </h2>
            </div>
            <Link
              to="/movie?status=now"
              className="group flex items-center gap-1 text-sm font-medium text-[#F6C453] transition-colors hover:text-[#f7cf6e]"
            >
              {t("home.viewAll")}
              <span className="transition-transform group-hover:translate-x-1">→</span>
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-5">
            {nowPlaying.map((movie) => renderMovieCard(movie, "now"))}
          </div>
        </section>

        {/* UPCOMING */}
        <section className="mb-14">
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <CalendarClock className="h-6 w-6 text-[#F6C453]" />
              <h2 className="text-2xl font-bold text-white md:text-3xl">
                {t("home.upcomingTitle")}
              </h2>
            </div>
            <Link
              to="/movie?status=upcoming"
              className="group flex items-center gap-1 text-sm font-medium text-[#F6C453] transition-colors hover:text-[#f7cf6e]"
            >
              {t("home.viewAll")}
              <span className="transition-transform group-hover:translate-x-1">→</span>
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-5">
            {upcoming.map((movie) => renderMovieCard(movie, "upcoming"))}
          </div>
        </section>

        {/* QUICK BOOKING */}
        <section className="mt-10 rounded-2xl border border-[#2B3444] bg-[#171D29] p-6 sm:p-8">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F6C453]">
                {t("home.quickBookingBadge")}
              </p>
              <h2 className="text-2xl font-bold text-white sm:text-3xl">
                {t("home.quickBookingTitle")}
              </h2>
              <p className="max-w-2xl text-sm text-white/70">
                {t("home.quickBookingDesc")}
              </p>
            </div>
            <Link
              to="/movie?status=now"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#F6C453] px-6 py-3 text-sm font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e]"
            >
              <Ticket className="h-4 w-4" />
              {t("home.quickBookingBtn")}
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

export default Home;
