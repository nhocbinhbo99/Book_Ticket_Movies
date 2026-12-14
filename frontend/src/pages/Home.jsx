import { useEffect, useState } from "react";
import { CalendarClock, Film, Star, Ticket } from "lucide-react";
import Banner from "../components/Banner";
import { getNowPlayingMovies, getUpcomingMovies } from "../services/movies";
import { Link } from "react-router-dom";

function Home() {
  const [nowPlaying, setNowPlaying] = useState([]);
  const [upcoming, setUpcoming] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMovies = async () => {
      try {
        const [nowPlayingRes, upcomingRes] = await Promise.all([
          getNowPlayingMovies(1),
          getUpcomingMovies(1)
        ]);

        // Chỉ lấy 5 phim mỗi loại
        setNowPlaying(nowPlayingRes.slice(0, 5));
        setUpcoming(upcomingRes.slice(0, 5));
      } catch (error) {
        console.error("Error fetching movies:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchMovies();
  }, []);

  const MovieCard = ({ movie, type }) => (
    <Link
      to={`/movie/${movie.id}`}
      className="group relative block overflow-hidden rounded-xl border border-[#2B3444] bg-[#171D29] shadow-lg transition-all duration-300 hover:-translate-y-1.5 hover:border-[#F6C453]/60"
    >
      {/* Status Badge */}
      {type === "upcoming" && (
        <div className="absolute left-3 top-3 z-10 rounded-full bg-[#171D29]/90 px-2.5 py-1 text-[11px] font-semibold text-white border border-white/15">
          Sắp chiếu
        </div>
      )}
      {type === "now" && (
        <div className="absolute left-3 top-3 z-10 rounded-full bg-emerald-600/90 px-2.5 py-1 text-[11px] font-semibold text-white">
          Đang chiếu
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
              ? new Date(movie.release_date).toLocaleDateString("vi-VN")
              : "Đang cập nhật"}
          </span>
          <span className="font-semibold text-[#F6C453]">
            {type === "now" ? "Đặt vé →" : "Chi tiết →"}
          </span>
        </div>
      </div>

      {/* Hover overlay (no nested button inside Link) */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/65 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
        <span className="rounded-full bg-[#F6C453] px-5 py-2 text-xs font-bold uppercase tracking-wide text-[#0D1017]">
          {type === "now" ? "Xem suất chiếu" : "Xem chi tiết"}
        </span>
      </div>
    </Link>
  );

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
    <div className="min-h-screen">
      <Banner />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        {/* PHIM ĐANG CHIẾU */}
        <section className="mb-14">
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Film className="h-6 w-6 text-[#F6C453]" />
              <h2 className="text-2xl font-bold text-white md:text-3xl">
                Phim đang chiếu
              </h2>
            </div>
            <Link
              to="/movie?status=now"
              className="group flex items-center gap-1 text-sm font-medium text-[#F6C453] transition-colors hover:text-[#f7cf6e]"
            >
              Xem tất cả
              <span className="transition-transform group-hover:translate-x-1">→</span>
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-5">
            {nowPlaying.map((movie) => (
              <MovieCard key={movie.id} movie={movie} type="now" />
            ))}
          </div>
        </section>

        {/* PHIM SẮP CHIẾU */}
        <section className="mb-14">
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <CalendarClock className="h-6 w-6 text-[#F6C453]" />
              <h2 className="text-2xl font-bold text-white md:text-3xl">
                Phim sắp chiếu
              </h2>
            </div>
            <Link
              to="/movie?status=upcoming"
              className="group flex items-center gap-1 text-sm font-medium text-[#F6C453] transition-colors hover:text-[#f7cf6e]"
            >
              Xem tất cả
              <span className="transition-transform group-hover:translate-x-1">→</span>
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-5">
            {upcoming.map((movie) => (
              <MovieCard key={movie.id} movie={movie} type="upcoming" />
            ))}
          </div>
        </section>

        {/* ĐẶT VÉ NHANH */}
        <section className="mt-10 rounded-2xl border border-[#2B3444] bg-[#171D29] p-6 sm:p-8">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F6C453]">
                Đặt vé trực tuyến
              </p>
              <h2 className="text-2xl font-bold text-white sm:text-3xl">
                Chọn suất chiếu và giữ ghế theo thời gian thực
              </h2>
              <p className="max-w-2xl text-sm text-white/70">
                Kiểm tra lịch chiếu theo ngày, chọn ghế trực tiếp trên sơ đồ phòng và thanh toán nhanh qua VietQR để nhận vé QR điện tử.
              </p>
            </div>
            <Link
              to="/movie?status=now"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#F6C453] px-6 py-3 text-sm font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e]"
            >
              <Ticket className="h-4 w-4" />
              Xem lịch chiếu hôm nay
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

export default Home;
