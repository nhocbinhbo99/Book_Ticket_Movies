import { useEffect, useState } from "react";
import { Film, Heart, RotateCcw, Star } from "lucide-react";
import {
  getNowPlayingMovies,
  getUpcomingMovies,
} from "../services/movies";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import video from "../assets/Tạo_Video_Giới_Thiệu_Kết_Thúc.mp4";
import { useAuth } from "../context/AuthContext";
import { getFavorites, toggleFavorite } from "../services/favorites";
import { getMyBookings } from "../services/bookings";

const STATUS_FROM_QUERY = {
  now: "Đang chiếu",
  upcoming: "Sắp chiếu",
  favorites: "Yêu thích",
  recommended: "Có thể bạn thích",
};

const QUERY_FROM_STATUS = {
  "Đang chiếu": "now",
  "Sắp chiếu": "upcoming",
  "Yêu thích": "favorites",
  "Có thể bạn thích": "recommended",
};

function Movie() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const initialStatus =
    STATUS_FROM_QUERY[searchParams.get("status")] ||
    location.state?.filterStatus ||
    "Đang chiếu";

  const [movies, setMovies] = useState([]);
  const [filteredMovies, setFilteredMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedGenre, setSelectedGenre] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState(initialStatus);

  useEffect(() => {
    const statusParam = searchParams.get("status");
    if (statusParam && STATUS_FROM_QUERY[statusParam]) {
      setSelectedStatus(STATUS_FROM_QUERY[statusParam]);
    } else if (location.state?.filterStatus) {
      setSelectedStatus(location.state.filterStatus);
    }
  }, [searchParams, location.state]);

  const handleStatusChange = (nextStatus) => {
    setSelectedStatus(nextStatus);
    const queryValue = QUERY_FROM_STATUS[nextStatus];
    if (queryValue) {
      setSearchParams({ status: queryValue }, { replace: true });
    }
  };

  // Advanced filters
  const [minYear, setMinYear] = useState("");
  const [maxYear, setMaxYear] = useState(2026);
  const [selectedRating, setSelectedRating] = useState(0);
  const [selectedRuntime, setSelectedRuntime] = useState("all");
  const [topGenres, setTopGenres] = useState([]);

  const [favoriteIds, setFavoriteIds] = useState([]);
  const { token } = useAuth();

  const [currentPage, setCurrentPage] = useState(1);
  const [visibleCount, setVisibleCount] = useState(20);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMoreAPI, setHasMoreAPI] = useState(true);

  // Fetch movies
  useEffect(() => {
    const fetchMovies = async () => {
      setLoading(true);
      try {
        const nowPlaying = await getNowPlayingMovies(1);
        const upcoming = await getUpcomingMovies(1);
        const allMovies = [...nowPlaying, ...upcoming];
        setMovies(allMovies);
        setFilteredMovies(allMovies);
        setCurrentPage(1);
        setHasMoreAPI(nowPlaying.length > 0 || upcoming.length > 0);
      } catch (error) {
        console.error("Error fetching movies:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchMovies();
  }, []);

  // Fetch favorites from DB
  useEffect(() => {
    const fetchFavorites = async () => {
      if (token) {
        try {
          const data = await getFavorites(token);
          if (data && data.favorites) {
            setFavoriteIds(data.favorites);
          }
        } catch (error) {
          console.error("Error fetching favorites:", error);
        }
      } else {
        setFavoriteIds([]);
      }
    };
    fetchFavorites();
  }, [token]);

  // Fetch bookings and calculate top genres for recommendations
  useEffect(() => {
    const fetchTopGenres = async () => {
      if (!token) {
        setTopGenres([]);
        return;
      }
      try {
        const bookings = await getMyBookings(token);

        let bookedMovieIds = [];
        if (bookings && Array.isArray(bookings)) {
          bookings.forEach(b => {
            if (b.showtime?.movie?.id) bookedMovieIds.push(b.showtime.movie.id);
            else if (b.showtime?.movie?.tmdbId) bookedMovieIds.push(b.showtime.movie.tmdbId);
            else if (b.movie?.id) bookedMovieIds.push(b.movie.id);
          });
        }

        // Chỉ dùng các ID phim từ vé đã mua để gợi ý
        const interestedIds = bookedMovieIds.map(Number);

        const genreCounts = {};
        interestedIds.forEach(id => {
          const m = movies.find(movie => movie.id === id);
          if (m && m.genre_ids) {
            m.genre_ids.forEach(gId => {
              genreCounts[gId] = (genreCounts[gId] || 0) + 1;
            });
          }
        });

        const sortedGenres = Object.entries(genreCounts)
          .sort((a, b) => b[1] - a[1])
          .map(entry => Number(entry[0]));

        setTopGenres(sortedGenres);
      } catch (err) {
        console.error("Error fetching bookings for recommendations:", err);
      }
    };

    if (movies.length > 0) {
      fetchTopGenres();
    }
  }, [token, favoriteIds, movies]);

  // Reset visibleCount when filters change
  useEffect(() => {
    setVisibleCount(20);
  }, [selectedStatus, selectedGenre, minYear, maxYear, selectedRating, selectedRuntime]);

  // Auto apply filters when filters change
  useEffect(() => {
    let baseMovies = movies;
    if (selectedStatus === "Yêu thích") {
      baseMovies = movies.filter(movie => favoriteIds.includes(movie.id));
    }

    const now = new Date();

    const filtered = baseMovies.filter((movie) => {
      const releaseDate = new Date(movie.release_date);
      const releaseYear = releaseDate.getFullYear();

      if (selectedStatus === "Đang chiếu" && releaseDate > now) return false;
      if (selectedStatus === "Sắp chiếu" && releaseDate <= now) return false;

      if (selectedGenre !== "all" && !movie.genre_ids?.includes(parseInt(selectedGenre))) {
        return false;
      }

      // Advanced Filters
      if (minYear && releaseYear < parseInt(minYear)) return false;
      if (maxYear && releaseYear > parseInt(maxYear)) return false;
      if (selectedRating > 0 && (movie.vote_average || 0) < selectedRating) return false;

      if (selectedRuntime !== "all") {
        // API TMDB không trả về runtime ở list, ta tạo giả lập (mock) dựa trên ID để test logic lọc
        const r = movie.runtime || (85 + (movie.id % 50));

        if (selectedRuntime === "short" && r >= 90) return false;
        if (selectedRuntime === "medium" && (r < 90 || r > 120)) return false;
        if (selectedRuntime === "long" && r <= 120) return false;
      }

      return true;
    });

    // Recommendation Sorting for "Có thể bạn thích"
    if (selectedStatus === "Có thể bạn thích") {
      if (topGenres.length > 0) {
        filtered.sort((a, b) => {
          const scoreA = a.genre_ids?.reduce((sum, g) => sum + (topGenres.includes(g) ? (topGenres.length - topGenres.indexOf(g)) : 0), 0) || 0;
          const scoreB = b.genre_ids?.reduce((sum, g) => sum + (topGenres.includes(g) ? (topGenres.length - topGenres.indexOf(g)) : 0), 0) || 0;
          return scoreB - scoreA;
        });
      } else {
        filtered.sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
      }
    }

    setFilteredMovies(filtered);
  }, [selectedStatus, selectedGenre, minYear, maxYear, selectedRating, selectedRuntime, movies, favoriteIds, topGenres]);

  // reset filter
  const resetFilters = () => {
    setSelectedStatus("Đang chiếu");
    setSelectedGenre("all");
    setMinYear("");
    setMaxYear(2026);
    setSelectedRating(0);
    setSelectedRuntime("all");
    setVisibleCount(20);
  };

  const handleToggleFavorite = async (e, movie) => {
    e.preventDefault();
    e.stopPropagation();

    if (!token) {
      alert("Vui lòng đăng nhập để lưu phim yêu thích.");
      return;
    }

    try {
      // Optimistic update
      const isFav = favoriteIds.includes(movie.id);
      setFavoriteIds(prev =>
        isFav ? prev.filter(id => id !== movie.id) : [...prev, movie.id]
      );

      const data = await toggleFavorite(movie.id, token);
      if (data && typeof data.added === "boolean") {
        // Sync with actual state from server if we want to be exact,
        // but optimistic is usually enough unless it errors
      }
    } catch (error) {
      console.error("Error toggling favorite:", error);
      // Revert optimistic update
      const isFav = favoriteIds.includes(movie.id);
      setFavoriteIds(prev =>
        !isFav ? prev.filter(id => id !== movie.id) : [...prev, movie.id]
      );
      alert("Có lỗi xảy ra, vui lòng thử lại.");
    }
  };

  const handleLoadMore = async () => {
    const nextCount = visibleCount + 10;

    if (selectedStatus !== "Yêu thích" && selectedStatus !== "Có thể bạn thích" && nextCount > filteredMovies.length && hasMoreAPI) {
      const nextPage = currentPage + 1;
      setLoadingMore(true);
      try {
        const nowPlaying = await getNowPlayingMovies(nextPage);
        const upcoming = await getUpcomingMovies(nextPage);
        const allNewMovies = [...nowPlaying, ...upcoming];

        if (nowPlaying.length === 0 && upcoming.length === 0) {
          setHasMoreAPI(false);
        } else {
          const newUnique = allNewMovies.filter(
            newMovie => !movies.some(existing => existing.id === newMovie.id)
          );
          setMovies(prev => [...prev, ...newUnique]);
          setCurrentPage(nextPage);
        }
      } catch (error) {
        console.error("Error fetching more movies:", error);
      } finally {
        setLoadingMore(false);
      }
    }

    setVisibleCount(nextCount);
  };

  const genres = [
    { id: "all", name: "Tất cả" },
    { id: "28", name: "Hành động" },
    { id: "12", name: "Phiêu lưu" },
    { id: "16", name: "Hoạt hình" },
    { id: "35", name: "Hài" },
    { id: "18", name: "Chính kịch" },
    { id: "27", name: "Kinh dị" },
    { id: "10749", name: "Tình cảm" },
    { id: "878", name: "Viễn tưởng" },
  ];

  const MovieCard = ({ movie }) => {
    const releaseDate = new Date(movie.release_date);
    const now = new Date();
    const isUpcoming = releaseDate > now;
    const formattedDate = Number.isNaN(releaseDate.getTime())
      ? "Đang cập nhật"
      : releaseDate.toLocaleDateString("vi-VN");
    const isFav = favoriteIds.includes(movie.id);

    return (
      <div className="group relative overflow-hidden rounded-xl border border-[#2B3444] bg-[#171D29] shadow-lg transition-all duration-300 hover:-translate-y-1.5 hover:border-[#F6C453]/60">
        {/* Favorite Button (sibling outside Link to avoid nested interactive elements) */}
        <button
          type="button"
          aria-label={isFav ? `Bỏ thích ${movie.title}` : `Yêu thích ${movie.title}`}
          onClick={(e) => handleToggleFavorite(e, movie)}
          className="absolute right-3 top-3 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white backdrop-blur-sm transition hover:scale-110"
        >
          <Heart className={`h-4 w-4 ${isFav ? "fill-red-500 text-red-500" : "text-white"}`} />
        </button>

        <Link to={`/movie/${movie.id}`} className="block">
          {/* Poster Container */}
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

            {/* Status Badge */}
            {isUpcoming ? (
              <div className="absolute left-3 top-3 z-10 rounded-full border border-white/15 bg-[#171D29]/90 px-2.5 py-1 text-[11px] font-semibold text-white">
                Sắp chiếu
              </div>
            ) : (
              <div className="absolute left-3 top-3 z-10 rounded-full bg-emerald-600/90 px-2.5 py-1 text-[11px] font-semibold text-white">
                Đang chiếu
              </div>
            )}

            {/* Rating Badge */}
            {movie.vote_average > 0 && (
              <div className="absolute right-12 top-3 z-10 flex items-center gap-1 rounded-full border border-white/10 bg-[#0D1017]/80 px-2 py-0.5 text-xs backdrop-blur-md">
                <Star className="h-3 w-3 fill-[#F6C453] text-[#F6C453]" />
                <span className="font-semibold tabular-nums text-white">
                  {movie.vote_average.toFixed(1)}
                </span>
              </div>
            )}

            {/* Hover Action */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/65 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
              <span className="rounded-full bg-[#F6C453] px-5 py-2 text-xs font-bold uppercase tracking-wide text-[#0D1017]">
                {isUpcoming ? "Xem chi tiết" : "Xem suất chiếu"}
              </span>
            </div>
          </div>

          {/* Info Section */}
          <div className="p-4">
            <h3 className="mb-2 line-clamp-2 min-h-[2.5rem] text-sm font-bold text-white transition-colors group-hover:text-[#F6C453]">
              {movie.title}
            </h3>

            <div className="flex items-center justify-between text-xs text-gray-400">
              <span>{formattedDate}</span>
              <span className="font-semibold text-[#F6C453]">
                {isUpcoming ? "Chi tiết →" : "Đặt vé →"}
              </span>
            </div>
          </div>
        </Link>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-900 to-black flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-yellow-500 mx-auto mb-4"></div>
          <p className="text-white text-lg">Đang tải phim...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-x-clip">

      {/* VIDEO HERO SECTION (compact on mobile) */}
      <div className="relative h-[210px] w-full overflow-hidden sm:h-[320px]">
        <video
          src={video}
          className="h-full w-full object-cover"
          autoPlay
          muted
          loop
          playsInline
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0D1017] via-[#0D1017]/55 to-transparent" />

        {/* Hero Text */}
        <div className="absolute bottom-6 left-0 right-0 z-10 px-4 text-center">
          <h1 className="text-2xl font-bold text-white sm:text-4xl">
            Phim tại rạp
          </h1>
          <p className="mt-1.5 text-sm text-gray-300 sm:text-base">
            Chọn phim và xem suất chiếu còn vé
          </p>
        </div>
      </div>

      {/* FILTER SECTION */}
      <section className="sticky top-0 z-20 border-b border-[#2B3444] bg-[#0D1017]/95 py-4 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">

          {/* Status Tabs (scrollable horizontally on mobile, no page overflow) */}
          <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
            {["Đang chiếu", "Sắp chiếu", "Yêu thích", "Có thể bạn thích"].map((statusLabel) => (
              <button
                type="button"
                key={statusLabel}
                onClick={() => handleStatusChange(statusLabel)}
                className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${
                  selectedStatus === statusLabel
                    ? "bg-[#F6C453] text-[#0D1017]"
                    : "border border-[#2B3444] bg-[#171D29] text-gray-300 hover:bg-white/10"
                }`}
              >
                {statusLabel}
              </button>
            ))}
          </div>

          {/* Genre Filter */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-sm text-gray-400">Thể loại:</span>
            {genres.map((genre) => (
              <button
                type="button"
                key={genre.id}
                onClick={() => setSelectedGenre(genre.id)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition sm:text-sm ${
                  selectedGenre === genre.id
                    ? "bg-[#F6C453] font-semibold text-[#0D1017]"
                    : "border border-[#2B3444] bg-[#171D29] text-gray-300 hover:bg-white/10"
                }`}
              >
                {genre.name}
              </button>
            ))}

            <button
              type="button"
              onClick={resetFilters}
              className="ml-auto flex items-center gap-1.5 rounded-full border border-[#2B3444] bg-[#171D29] px-3.5 py-1.5 text-xs font-medium text-white/80 transition hover:border-[#F6C453] hover:text-[#F6C453] sm:text-sm"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Đặt lại
            </button>
          </div>



          {/* Results Count */}
          <div className="mt-4 text-sm text-gray-400">
            Đang hiển thị <span className="font-bold text-[#F6C453]">{Math.min(filteredMovies.length, visibleCount)}</span> phim
          </div>
        </div>
      </section>

      {/* MOVIE GRID */}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        {filteredMovies.length === 0 ? (
          selectedStatus === "Yêu thích" ? (
            <div className="rounded-3xl border border-[#2B3444] bg-[#171D29] py-16 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] text-[#F6C453] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                <Heart className="h-7 w-7" />
              </div>
              <h3 className="mb-2 text-xl font-bold text-white">Chưa có phim yêu thích</h3>
              <p className="text-sm text-gray-400">Nhấn vào biểu tượng trái tim ở góc trên poster phim để lưu vào danh sách.</p>
            </div>
          ) : (
            <div className="rounded-3xl border border-[#2B3444] bg-[#171D29] py-16 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] text-[#F6C453] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                <Film className="h-7 w-7" />
              </div>
              <h3 className="mb-2 text-xl font-bold text-white">Không tìm thấy phim phù hợp</h3>
              <p className="text-sm text-gray-400">Hãy thử chọn thể loại hoặc danh mục khác.</p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 rounded-xl bg-[#F6C453] px-5 py-2.5 text-sm font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e]"
              >
                Đặt lại bộ lọc
              </button>
            </div>
          )
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 md:grid-cols-4 lg:grid-cols-5">
              {filteredMovies.slice(0, visibleCount).map((movie) => (
                <MovieCard key={movie.id} movie={movie} />
              ))}
            </div>

            {/* Load More Button */}
            {((selectedStatus !== "Yêu thích" && selectedStatus !== "Có thể bạn thích" && (visibleCount < filteredMovies.length || hasMoreAPI)) ||
              ((selectedStatus === "Yêu thích" || selectedStatus === "Có thể bạn thích") && visibleCount < filteredMovies.length)) && (
                <div className="mt-10 text-center">
                  <button
                    type="button"
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                    className={`rounded-xl border border-[#F6C453] bg-transparent px-7 py-2.5 text-sm font-semibold text-[#F6C453] transition hover:bg-[#F6C453] hover:text-[#0D1017] ${loadingMore ? "cursor-not-allowed opacity-50" : ""}`}
                  >
                    {loadingMore ? "Đang tải thêm…" : "Xem thêm phim"}
                  </button>
                </div>
              )}
          </>
        )}
      </div>
    </div>
  );
}

export default Movie;
