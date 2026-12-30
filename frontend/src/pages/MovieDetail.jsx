import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  FileText,
  Film,
  MessageSquare,
  Play,
  Star,
  User,
  Users,
  X,
} from "lucide-react";
import {
  getMovieCredits,
  getMovieDetail,
  getMovieTrailer,
} from "../services/movies";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { getFavorites, toggleFavorite } from "../services/favorites";

function MovieDetail() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { t, tmdbLang, locale, formatDate, localizeError } = useLanguage();
  const [movie, setMovie] = useState(null);
  const [credits, setCredits] = useState(null);
  const [trailer, setTrailer] = useState(null);
  const [showTrailer, setShowTrailer] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [newReview, setNewReview] = useState("");
  const [newName, setNewName] = useState("");
  const [rating, setRating] = useState(0);
  const [activeTab, setActiveTab] = useState("overview");
  const [isLoading, setIsLoading] = useState(true);
  const [isFavorite, setIsFavorite] = useState(false);
  const [showFullOverview, setShowFullOverview] = useState(false);
  const { token } = useAuth();

  useEffect(() => {
    let ignore = false;
    const fetchMovieData = async () => {
      setIsLoading(true);
      try {
        const [movieData, trailerVideo, creditsRes] = await Promise.all([
          getMovieDetail(id, tmdbLang),
          getMovieTrailer(id, tmdbLang),
          getMovieCredits(id, tmdbLang),
        ]);

        if (!ignore) {
          setMovie(movieData);
          setCredits(creditsRes);
          setTrailer(trailerVideo?.key || null);
        }
      } catch (error) {
        console.error("Error fetching movie data:", error);
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    };

    const checkFavoriteStatus = async () => {
      if (token && id) {
        try {
          const data = await getFavorites(token);
          if (!ignore && data?.favorites?.includes(Number(id))) {
            setIsFavorite(true);
          }
        } catch (error) {
          console.error("Error fetching favorite status:", error);
        }
      }
    };

    fetchMovieData();
    checkFavoriteStatus();

    return () => {
      ignore = true;
    };
  }, [id, token, tmdbLang]);

  const handleToggleFavorite = async () => {
    if (!token) {
      alert(t("movies.loginFavoriteAlert"));
      navigate("/account");
      return;
    }

    try {
      setIsFavorite(!isFavorite);

      const data = await toggleFavorite(Number(id), token);
      if (data && typeof data.added === "boolean") {
        setIsFavorite(data.added);
      }
    } catch (error) {
      console.error("Error toggling favorite:", error);
      setIsFavorite(isFavorite);
      alert(localizeError(error.message));
    }
  };

  const addReview = () => {
    if (!newReview || !newName || rating === 0) return;
    setReviews([
      ...reviews,
      {
        name: newName,
        text: newReview,
        rating,
        date: formatDate(new Date()),
      },
    ]);
    setNewReview("");
    setNewName("");
    setRating(0);
  };

  const director =
    credits?.crew?.find((member) => member.job === "Director")?.name ||
    t("common.updating");
  const writers = credits?.crew
    ?.filter(
      (member) =>
        member.job === "Screenplay" ||
        member.job === "Writer" ||
        member.job === "Story",
    )
    .slice(0, 3);
  const mainCast = credits?.cast?.slice(0, 10) || [];

  const formatRuntime = (minutes) => {
    if (!minutes || minutes === 0) return t("common.updating");
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours === 0) return t("common.minutesOnly", { mins });
    return t("common.hoursMinutes", { hours, mins });
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-gray-900 to-black">
        <div className="text-center">
          <div className="mx-auto mb-4 h-16 w-16 animate-spin rounded-full border-b-2 border-t-2 border-yellow-500" />
          <p className="text-lg text-white">{t("movieDetail.loading")}</p>
        </div>
      </div>
    );
  }

  if (!movie) return null;

  const formatUsdCurrency = (amount) => {
    if (!amount || amount <= 0) return t("common.unannounced");
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const isUpcoming =
    movie.release_date && new Date(movie.release_date) > new Date();

  return (
    <div className="min-h-screen">
      {/* BACKDROP BANNER */}
      <div
        className="relative h-[420px] bg-cover bg-center bg-no-repeat sm:h-[520px]"
        style={{
          backgroundImage: `url(https://image.tmdb.org/t/p/original${movie.backdrop_path})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-[#0D1017] via-[#0D1017]/40 to-transparent" />

        {trailer && (
          <div className="absolute inset-0 flex items-center justify-center">
            <button
              type="button"
              aria-label={t("movieDetail.playTrailerAria")}
              onClick={() => setShowTrailer(true)}
              className="group relative flex h-20 w-20 items-center justify-center rounded-full border border-white/30 bg-[#0D1017]/60 text-white backdrop-blur-md transition-all duration-300 hover:scale-105 hover:border-[#F6C453] hover:bg-[#F6C453] hover:text-[#0D1017]"
            >
              <Play className="ml-1 h-8 w-8 fill-current" />
            </button>
          </div>
        )}
      </div>

      {/* MAIN CONTENT */}
      <div className="relative -mt-28 mx-auto max-w-7xl px-6 pb-16">
        <div className="flex flex-col gap-8 md:flex-row">
          {/* POSTER */}
          <div className="shrink-0 md:w-72">
            <img
              src={`${import.meta.env.VITE_IMG_URL}${movie.poster_path}`}
              alt={movie.title}
              className="w-full rounded-xl border border-gray-700 shadow-2xl"
            />

            {/* Quick Actions */}
            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => navigate(`/movie/ticketbooking/${movie.id}`)}
                className="w-full rounded-xl bg-[#F6C453] py-3 text-sm font-bold text-[#0D1017] transition hover:bg-[#f7cf6e]"
              >
                {isUpcoming
                  ? t("movieDetail.upcomingScheduleBtn")
                  : t("movieDetail.bookTicketBtn")}
              </button>
              <button
                type="button"
                onClick={handleToggleFavorite}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#2B3444] bg-[#171D29] py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                {isFavorite ? t("movieDetail.addedFav") : t("movieDetail.addFav")}
              </button>
            </div>
          </div>

          {/* INFO */}
          <div className="flex-1">
            <h1 className="mb-2 text-3xl font-bold text-white md:text-4xl">
              {movie.title}
            </h1>

            {movie.original_title !== movie.title && (
              <p className="mb-3 text-sm text-gray-400">{movie.original_title}</p>
            )}

            {/* Stats Row */}
            <div className="mb-4 flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#171D29] px-3 py-1 text-xs shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                {movie.vote_average > 0 ? (
                  <>
                    <Star className="h-3.5 w-3.5 fill-[#F6C453] text-[#F6C453]" />
                    <span className="font-semibold tabular-nums text-white">
                      {movie.vote_average.toFixed(1)}
                    </span>
                    <span className="text-white/45">/10</span>
                  </>
                ) : (
                  <span className="font-medium text-white/60">
                    {t("movieDetail.noRating")}
                  </span>
                )}
              </div>
              {movie.release_date && (
                <div className="rounded-full border border-[#2B3444] bg-[#171D29] px-3 py-1 text-xs text-gray-300">
                  {t("movieDetail.releasePrefix")} {formatDate(movie.release_date)}
                </div>
              )}
              {movie.runtime > 0 && (
                <div className="rounded-full border border-[#2B3444] bg-[#171D29] px-3 py-1 text-xs text-gray-300">
                  {formatRuntime(movie.runtime)}
                </div>
              )}
              <div className="rounded-full border border-[#2B3444] bg-[#171D29] px-3 py-1 text-xs text-gray-300">
                {isUpcoming ? t("common.upcoming") : t("common.nowShowing")}
              </div>
            </div>

            {/* Genres */}
            <div className="mb-6 flex flex-wrap gap-2">
              {movie.genres?.slice(0, 5).map((g) => (
                <span
                  key={g.id}
                  className="rounded-full border border-[#2B3444] bg-[#171D29] px-3 py-1 text-xs font-medium text-gray-300"
                >
                  {g.name}
                </span>
              ))}
            </div>

            {/* TABS */}
            <div className="mb-6 border-b border-[#2B3444]">
              <div className="flex gap-6">
                {[
                  { id: "overview", label: t("movieDetail.tabOverview"), Icon: FileText },
                  { id: "cast", label: t("movieDetail.tabCast"), Icon: Users },
                  {
                    id: "reviews",
                    label: t("movieDetail.tabReviews", { count: reviews.length }),
                    Icon: MessageSquare,
                  },
                ].map((tabItem) => {
                  const Icon = tabItem.Icon;
                  return (
                    <button
                      type="button"
                      key={tabItem.id}
                      onClick={() => setActiveTab(tabItem.id)}
                      className={`relative flex items-center gap-2 pb-3 text-sm font-semibold transition-colors ${
                        activeTab === tabItem.id
                          ? "text-[#F6C453]"
                          : "text-gray-400 hover:text-white"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{tabItem.label}</span>
                      {activeTab === tabItem.id && (
                        <div className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-[#F6C453]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* TAB CONTENT */}
            {activeTab === "overview" && (
              <div className="rounded-2xl border border-[#2B3444] bg-[#171D29] p-6">
                <h3 className="mb-2.5 text-base font-semibold text-white">
                  {t("movieDetail.synopsisHeading")}
                </h3>
                <p className="text-sm leading-relaxed text-gray-300">
                  {movie.overview
                    ? showFullOverview
                      ? movie.overview
                      : movie.overview.slice(0, 350)
                    : t("movieDetail.noSynopsis")}
                  {movie.overview?.length > 350 && (
                    <button
                      type="button"
                      onClick={() => setShowFullOverview(!showFullOverview)}
                      className="ml-2 text-xs font-semibold text-[#F6C453] hover:underline"
                    >
                      {showFullOverview ? t("movieDetail.collapse") : t("movieDetail.readMore")}
                    </button>
                  )}
                </p>

                {/* Additional Info */}
                <div className="mt-6 grid grid-cols-2 gap-4 border-t border-[#2B3444] pt-5 sm:grid-cols-3">
                  <div>
                    <p className="mb-1 text-xs font-medium uppercase tracking-wider text-gray-400">
                      {t("movieDetail.director")}
                    </p>
                    <p className="text-sm font-semibold text-white">{director}</p>
                  </div>
                  {writers && writers.length > 0 && (
                    <div>
                      <p className="mb-1 text-xs font-medium uppercase tracking-wider text-gray-400">
                        {t("movieDetail.writers")}
                      </p>
                      <p className="text-sm text-white">
                        {writers.map((w) => w.name).join(", ")}
                      </p>
                    </div>
                  )}
                  <div>
                    <p className="mb-1 text-xs font-medium uppercase tracking-wider text-gray-400">
                      {t("movieDetail.runtime")}
                    </p>
                    <p className="text-sm text-white">{formatRuntime(movie.runtime)}</p>
                  </div>
                  <div>
                    <p className="mb-1 text-xs font-medium uppercase tracking-wider text-gray-400">
                      {t("movieDetail.originalLang")}
                    </p>
                    <p className="text-sm text-white">
                      {movie.spoken_languages
                        ?.map((l) => l.name || l.english_name)
                        .slice(0, 2)
                        .join(", ") || t("common.updating")}
                    </p>
                  </div>
                  <div>
                    <p className="mb-1 text-xs font-medium uppercase tracking-wider text-gray-400">
                      {t("movieDetail.country")}
                    </p>
                    <p className="text-sm text-white">
                      {movie.production_countries
                        ?.map((c) => c.name)
                        .slice(0, 2)
                        .join(", ") || t("common.updating")}
                    </p>
                  </div>
                  {movie.budget > 0 && (
                    <div>
                      <p className="mb-1 text-xs font-medium uppercase tracking-wider text-gray-400">
                        {t("movieDetail.budget")}
                      </p>
                      <p className="text-sm text-white">{formatUsdCurrency(movie.budget)}</p>
                    </div>
                  )}
                  {movie.revenue > 0 && (
                    <div>
                      <p className="mb-1 text-xs font-medium uppercase tracking-wider text-gray-400">
                        {t("movieDetail.revenue")}
                      </p>
                      <p className="text-sm font-semibold text-[#F6C453]">
                        {formatUsdCurrency(movie.revenue)}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === "cast" && (
              <div className="space-y-5">
                {/* DIRECTOR */}
                <div className="rounded-2xl border border-[#2B3444] bg-[#171D29] p-5">
                  <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F6C453]">
                    <Film className="h-4 w-4" />
                    <span>{t("movieDetail.director")}</span>
                  </h3>
                  <div className="flex items-center gap-3 rounded-xl border border-[#2B3444] bg-[#0D1017]/60 p-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-white/80">
                      <User className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">{director}</p>
                      <p className="text-xs text-gray-400">{t("movieDetail.leadDirector")}</p>
                    </div>
                  </div>
                </div>

                {/* CAST */}
                <div className="rounded-2xl border border-[#2B3444] bg-[#171D29] p-5">
                  <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F6C453]">
                    <Users className="h-4 w-4" />
                    <span>{t("movieDetail.mainCast")}</span>
                  </h3>
                  {mainCast.length === 0 ? (
                    <p className="py-6 text-center text-sm text-gray-400">
                      {t("movieDetail.updatingCast")}
                    </p>
                  ) : (
                    <div className="grid max-h-[420px] gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
                      {mainCast.map((actor) => (
                        <div
                          key={actor.cast_id || actor.id}
                          className="flex items-center gap-3 rounded-xl border border-[#2B3444] bg-[#0D1017]/60 p-2.5 transition hover:border-[#F6C453]/40"
                        >
                          {actor.profile_path ? (
                            <img
                              src={`https://image.tmdb.org/t/p/w185${actor.profile_path}`}
                              alt={actor.name}
                              className="h-11 w-11 shrink-0 rounded-full object-cover"
                            />
                          ) : (
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/60">
                              <User className="h-5 w-5" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-white">{actor.name}</p>
                            <p className="truncate text-xs text-gray-400">
                              {actor.character
                                ? t("movieDetail.actorRole", { character: actor.character })
                                : t("movieDetail.actorFallback")}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === "reviews" && (
              <div className="space-y-5">
                {reviews.length === 0 ? (
                  <div className="rounded-2xl border border-[#2B3444] bg-[#171D29] p-8 text-center">
                    <MessageSquare className="mx-auto mb-2.5 h-8 w-8 text-[#F6C453]" />
                    <p className="text-sm text-gray-300">{t("movieDetail.emptyReviews")}</p>
                  </div>
                ) : (
                  <div className="max-h-[360px] space-y-3 overflow-y-auto pr-1">
                    {reviews.map((r, i) => (
                      <div key={i} className="rounded-xl border border-[#2B3444] bg-[#171D29] p-4">
                        <div className="mb-1.5 flex items-center justify-between">
                          <p className="text-sm font-semibold text-white">{r.name}</p>
                          <p className="text-xs text-gray-400">{r.date}</p>
                        </div>
                        <div className="mb-2 flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`h-3.5 w-3.5 ${
                                star <= r.rating
                                  ? "fill-[#F6C453] text-[#F6C453]"
                                  : "text-gray-600"
                              }`}
                            />
                          ))}
                        </div>
                        <p className="text-sm text-gray-300">{r.text}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add Review Form */}
                <div className="rounded-2xl border border-[#2B3444] bg-[#171D29] p-5">
                  <h3 className="mb-3 text-sm font-semibold text-white">
                    {t("movieDetail.writeReview")}
                  </h3>

                  <input
                    type="text"
                    placeholder={t("movieDetail.displayNamePlaceholder")}
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="mb-3 w-full rounded-xl border border-[#2B3444] bg-[#0D1017] px-3.5 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-[#F6C453]"
                  />

                  <textarea
                    placeholder={t("movieDetail.reviewPlaceholder")}
                    value={newReview}
                    onChange={(e) => setNewReview(e.target.value)}
                    rows="3"
                    className="mb-3 w-full resize-none rounded-xl border border-[#2B3444] bg-[#0D1017] px-3.5 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-[#F6C453]"
                  />

                  {/* Star Rating */}
                  <div className="mb-4 flex items-center gap-3">
                    <span className="text-xs text-gray-400">
                      {t("movieDetail.ratingLabel")}
                    </span>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          type="button"
                          key={star}
                          aria-label={t("movieDetail.rateStarAria", { star })}
                          onClick={() => setRating(star)}
                          className="p-0.5 transition-transform hover:scale-110"
                        >
                          <Star
                            className={`h-5 w-5 ${
                              star <= rating
                                ? "fill-[#F6C453] text-[#F6C453]"
                                : "text-gray-600"
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={addReview}
                    className="rounded-xl bg-[#F6C453] px-5 py-2.5 text-sm font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e]"
                  >
                    {t("movieDetail.submitReview")}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* TRAILER MODAL */}
      {showTrailer && trailer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-md"
          onClick={() => setShowTrailer(false)}
        >
          <div
            className="relative w-[95%] max-w-6xl overflow-hidden rounded-2xl bg-black shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label={t("movieDetail.closeTrailerAria")}
              onClick={() => setShowTrailer(false)}
              className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition-all duration-300 hover:bg-red-600"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="relative w-full" style={{ paddingBottom: "56.25%" }}>
              <iframe
                className="absolute left-0 top-0 h-full w-full"
                src={`https://www.youtube.com/embed/${trailer}?autoplay=1&rel=0&modestbranding=1&showinfo=0&controls=1&vq=hd1080&quality=high&hd=1`}
                title="Movie Trailer"
                allowFullScreen
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                style={{ border: "none", objectFit: "contain" }}
              />
            </div>

            <div className="pointer-events-none absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4">
              <p className="font-semibold text-white">{movie?.title}</p>
              <p className="text-sm text-gray-300">{t("movieDetail.officialTrailer")}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default MovieDetail;
