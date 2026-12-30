import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, Heart, MessageSquare } from "lucide-react";
import { getNowPlayingMovies } from "../services/movies";
import { useLanguage } from "../context/LanguageContext";

function CinemaNews() {
  const [movies, setMovies] = useState([]);
  const [comments, setComments] = useState({});
  const [openMovieId, setOpenMovieId] = useState(null);
  const [loading, setLoading] = useState(true);
  const { t, tmdbLang, formatDate } = useLanguage();

  useEffect(() => {
    let ignore = false;
    const fetchMovies = async () => {
      try {
        const nowPlaying = await getNowPlayingMovies(1, tmdbLang);
        if (!ignore) {
          setMovies(Array.isArray(nowPlaying) ? nowPlaying.slice(0, 8) : []);
        }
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

  const addComment = (movieId, text) => {
    setComments((prev) => ({
      ...prev,
      [movieId]: [...(prev[movieId] || []), { text, likes: 0 }],
    }));
  };

  const likeComment = (movieId, index) => {
    setComments((prev) => {
      const updated = [...(prev[movieId] || [])];
      if (!updated[index]) return prev;
      updated[index] = { ...updated[index], likes: updated[index].likes + 1 };
      return { ...prev, [movieId]: updated };
    });
  };

  return (
    <div className="min-h-screen px-4 py-10 text-white sm:px-6">
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="rounded-3xl border border-[#2B3444] bg-[#171D29] p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#F6C453]">
            {t("news.kicker")}
          </p>
          <h1 className="mt-2 text-2xl font-bold sm:text-4xl">
            {t("news.title")}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-white/70">
            {t("news.subtitle")}
          </p>
        </header>

        {loading ? (
          <div className="py-16 text-center text-sm text-white/65">
            {t("news.loading")}
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {movies.map((movie) => {
              const releaseLabel = movie.release_date
                ? formatDate(movie.release_date)
                : t("common.updating");
              const isCommentsOpen = openMovieId === movie.id;
              const movieComments = comments[movie.id] || [];

              return (
                <article
                  key={movie.id}
                  className="flex flex-col gap-4 rounded-2xl border border-[#2B3444] bg-[#171D29] p-5 sm:flex-row"
                >
                  <Link to={`/movie/${movie.id}`} className="shrink-0">
                    <img
                      src={
                        movie.poster_path
                          ? `${import.meta.env.VITE_IMG_URL}${movie.poster_path}`
                          : "https://via.placeholder.com/300x450?text=No+Image"
                      }
                      alt={movie.title}
                      className="h-48 w-32 rounded-xl object-cover"
                    />
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-[#F6C453]">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>
                          {t("news.releasePrefix")} {releaseLabel}
                        </span>
                      </div>
                      <Link to={`/movie/${movie.id}`}>
                        <h2 className="mt-1.5 text-lg font-bold text-white transition hover:text-[#F6C453]">
                          {movie.title}
                        </h2>
                      </Link>
                      <p className="mt-2 line-clamp-3 text-sm leading-6 text-white/70">
                        {movie.overview || t("news.fallbackOverview")}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#2B3444] pt-3">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenMovieId(isCommentsOpen ? null : movie.id)
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-white/80 transition hover:text-[#F6C453]"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        <span>
                          {t("news.commentsLabel", { count: movieComments.length })}
                        </span>
                      </button>

                      <Link
                        to={`/movie/ticketbooking/${movie.id}`}
                        className="rounded-lg bg-[#F6C453] px-3.5 py-1.5 text-xs font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e]"
                      >
                        {t("news.viewShowtimes")}
                      </Link>
                    </div>

                    {isCommentsOpen && (
                      <CommentBox
                        movieId={movie.id}
                        comments={movieComments}
                        onAdd={addComment}
                        onLike={likeComment}
                        placeholder={t("news.writeCommentPlaceholder")}
                        sendLabel={t("common.send")}
                      />
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function CommentBox({ movieId, comments, onAdd, onLike, placeholder, sendLabel }) {
  const [text, setText] = useState("");

  return (
    <div className="mt-3 space-y-2 border-t border-[#2B3444] pt-3">
      <div className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={placeholder}
          className="flex-1 rounded-lg border border-[#2B3444] bg-[#0D1017] px-3 py-1.5 text-xs text-white outline-none focus:border-[#F6C453]"
        />
        <button
          type="button"
          onClick={() => {
            if (text.trim()) {
              onAdd(movieId, text.trim());
              setText("");
            }
          }}
          className="rounded-lg bg-[#F6C453] px-3 py-1.5 text-xs font-semibold text-[#0D1017]"
        >
          {sendLabel}
        </button>
      </div>

      {comments.map((c, i) => (
        <div
          key={i}
          className="flex items-center justify-between rounded-lg bg-[#0D1017]/80 px-3 py-2 text-xs"
        >
          <span className="text-white/85">{c.text}</span>
          <button
            type="button"
            onClick={() => onLike(movieId, i)}
            className="inline-flex items-center gap-1 text-red-400"
          >
            <Heart className="h-3 w-3" />
            <span>{c.likes}</span>
          </button>
        </div>
      ))}
    </div>
  );
}

export default CinemaNews;
