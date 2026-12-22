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
} from "lucide-react";
import { getMovieCredits } from "../services/movies";
import { useAuth } from "../context/AuthContext";
import { getFavorites, toggleFavorite } from "../services/favorites";

function MovieDetail() {
  const navigate = useNavigate();
  const { id } = useParams();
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
    const fetchMovieData = async () => {
      setIsLoading(true);
      try {
        const [movieRes, trailerRes, creditsRes] = await Promise.all([
          fetch(`https://api.themoviedb.org/3/movie/${id}?api_key=${import.meta.env.VITE_API_KEY}&language=vi-VN`),
          fetch(`https://api.themoviedb.org/3/movie/${id}/videos?api_key=${import.meta.env.VITE_API_KEY}`),
          getMovieCredits(id)
        ]);

        const movieData = await movieRes.json();
        const trailerData = await trailerRes.json();
        
        setMovie(movieData);
        setCredits(creditsRes);
        
        const yt = trailerData.results.find(
          (v) => v.type === "Trailer" && v.site === "YouTube"
        );
        if (yt) setTrailer(yt.key);
      } catch (error) {
        console.error("Error fetching movie data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    const checkFavoriteStatus = async () => {
      if (token && id) {
        try {
          const data = await getFavorites(token);
          if (data && data.favorites && data.favorites.includes(Number(id))) {
            setIsFavorite(true);
          }
        } catch (error) {
          console.error("Error fetching favorite status:", error);
        }
      }
    };

    fetchMovieData();
    checkFavoriteStatus();
  }, [id, token]);

  const handleToggleFavorite = async () => {
    if (!token) {
      alert("Vui lòng đăng nhập để lưu phim yêu thích.");
      navigate("/account");
      return;
    }
    
    try {
      // Optimitistic update
      setIsFavorite(!isFavorite);
      
      const data = await toggleFavorite(Number(id), token);
      if (data && typeof data.added === "boolean") {
        setIsFavorite(data.added);
      }
    } catch (error) {
      console.error("Error toggling favorite:", error);
      // Revert on error
      setIsFavorite(isFavorite);
      alert("Có lỗi xảy ra, vui lòng thử lại.");
    }
  };

  const addReview = () => {
    if (!newReview || !newName || rating === 0) return;
    setReviews([...reviews, { name: newName, text: newReview, rating, date: new Date().toLocaleDateString('vi-VN') }]);
    setNewReview("");
    setNewName("");
    setRating(0);
  };

  // Lấy thông tin đạo diễn và diễn viên
  const director = credits?.crew?.find(member => member.job === "Director")?.name || "Đang cập nhật";
  const writers = credits?.crew?.filter(member => member.job === "Screenplay" || member.job === "Writer" || member.job === "Story").slice(0, 3);
  const mainCast = credits?.cast?.slice(0, 10) || [];

  // Format runtime từ phút sang giờ và phút
  const formatRuntime = (minutes) => {
    if (!minutes || minutes === 0) return "Chưa cập nhật";
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours === 0) return `${mins} phút`;
    return `${hours} giờ ${mins} phút`;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-900 to-black flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-yellow-500 mx-auto mb-4"></div>
          <p className="text-white text-lg">Đang tải thông tin phim...</p>
        </div>
      </div>
    );
  }

  if (!movie) return null;

  const formatUsdCurrency = (amount) => {
    if (!amount || amount <= 0) return "Chưa công bố";
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="min-h-screen">
    {/* BACKDROP BANNER */}
<div
  className="relative h-[420px] bg-cover bg-center bg-no-repeat sm:h-[520px]"
  style={{
    backgroundImage: `url(https://image.tmdb.org/t/p/original${movie.backdrop_path})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center'
  }}
>
  <div className="absolute inset-0 bg-gradient-to-t from-[#0D1017] via-[#0D1017]/40 to-transparent" />
  
  {trailer && (
    <div className="absolute inset-0 flex items-center justify-center">
      <button
        type="button"
        aria-label="Phát trailer"
        onClick={() => setShowTrailer(true)}
        className="group relative flex h-20 w-20 items-center justify-center rounded-full border border-white/30 bg-[#0D1017]/60 text-white backdrop-blur-md transition-all duration-300 hover:scale-105 hover:border-[#F6C453] hover:bg-[#F6C453] hover:text-[#0D1017]"
      >
        <Play className="ml-1 h-8 w-8 fill-current" />
      </button>
    </div>
  )}
</div>

      {/* MAIN CONTENT */}
      <div className="max-w-7xl mx-auto px-6 relative -mt-28 pb-16">
        <div className="flex flex-col md:flex-row gap-8">
          
          {/* POSTER */}
          <div className="md:w-72 shrink-0">
            <img
              src={`${import.meta.env.VITE_IMG_URL}${movie.poster_path}`}
              alt={movie.title}
              className="w-full rounded-xl shadow-2xl border border-gray-700"
            />
            
            {/* Quick Actions */}
            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => navigate(`/movie/ticketbooking/${movie.id}`)}
                className="w-full rounded-xl bg-[#F6C453] py-3 text-sm font-bold text-[#0D1017] transition hover:bg-[#f7cf6e]"
              >
                {movie.release_date && new Date(movie.release_date) > new Date()
                  ? "Xem lịch chiếu dự kiến"
                  : "Xem suất chiếu & Đặt vé"}
              </button>
              <button
                type="button"
                onClick={handleToggleFavorite}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#2B3444] bg-[#171D29] py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                {isFavorite ? "Đã lưu vào yêu thích" : "Thêm vào yêu thích"}
              </button>
            </div>
          </div>

          {/* INFO */}
          <div className="flex-1">
            {/* Title */}
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
              {movie.title}
            </h1>
            
            {/* Original Title */}
            {movie.original_title !== movie.title && (
              <p className="text-gray-400 text-sm mb-3">{movie.original_title}</p>
            )}

            {/* Stats Row - ĐÃ SỬA: runtime thật từ API */}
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
                  <span className="font-medium text-white/60">Chưa có đánh giá</span>
                )}
              </div>
              {movie.release_date && (
                <div className="rounded-full border border-[#2B3444] bg-[#171D29] px-3 py-1 text-xs text-gray-300">
                  Khởi chiếu: {new Date(movie.release_date).toLocaleDateString("vi-VN")}
                </div>
              )}
              {movie.runtime > 0 && (
                <div className="rounded-full border border-[#2B3444] bg-[#171D29] px-3 py-1 text-xs text-gray-300">
                  {formatRuntime(movie.runtime)}
                </div>
              )}
              <div className="rounded-full border border-[#2B3444] bg-[#171D29] px-3 py-1 text-xs text-gray-300">
                {movie.release_date && new Date(movie.release_date) > new Date()
                  ? "Sắp chiếu"
                  : "Đang chiếu"}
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
                  { id: "overview", label: "Tổng quan", Icon: FileText },
                  { id: "cast", label: "Đạo diễn & Diễn viên", Icon: Users },
                  { id: "reviews", label: `Đánh giá (${reviews.length})`, Icon: MessageSquare },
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
                <h3 className="mb-2.5 text-base font-semibold text-white">Nội dung phim</h3>
                <p className="text-sm leading-relaxed text-gray-300">
                  {movie.overview
                    ? showFullOverview
                      ? movie.overview
                      : movie.overview.slice(0, 350)
                    : "Đang cập nhật tóm tắt nội dung phim."}
                  {movie.overview?.length > 350 && (
                    <button
                      type="button"
                      onClick={() => setShowFullOverview(!showFullOverview)}
                      className="ml-2 text-xs font-semibold text-[#F6C453] hover:underline"
                    >
                      {showFullOverview ? "Thu gọn" : "Xem thêm"}
                    </button>
                  )}
                </p>
                
                {/* Additional Info */}
                <div className="mt-6 grid grid-cols-2 gap-4 border-t border-[#2B3444] pt-5 sm:grid-cols-3">
                  <div>
                    <p className="mb-1 text-xs font-medium uppercase tracking-wider text-gray-400">Đạo diễn</p>
                    <p className="text-sm font-semibold text-white">{director}</p>
                  </div>
                  {writers && writers.length > 0 && (
                    <div>
                      <p className="mb-1 text-xs font-medium uppercase tracking-wider text-gray-400">Biên kịch</p>
                      <p className="text-sm text-white">{writers.map((w) => w.name).join(", ")}</p>
                    </div>
                  )}
                  <div>
                    <p className="mb-1 text-xs font-medium uppercase tracking-wider text-gray-400">Thời lượng</p>
                    <p className="text-sm text-white">{formatRuntime(movie.runtime)}</p>
                  </div>
                  <div>
                    <p className="mb-1 text-xs font-medium uppercase tracking-wider text-gray-400">Ngôn ngữ gốc</p>
                    <p className="text-sm text-white">
                      {movie.spoken_languages?.map((l) => l.name || l.english_name).slice(0, 2).join(", ") || "Đang cập nhật"}
                    </p>
                  </div>
                  <div>
                    <p className="mb-1 text-xs font-medium uppercase tracking-wider text-gray-400">Quốc gia</p>
                    <p className="text-sm text-white">
                      {movie.production_countries?.map((c) => c.name).slice(0, 2).join(", ") || "Đang cập nhật"}
                    </p>
                  </div>
                  {movie.budget > 0 && (
                    <div>
                      <p className="mb-1 text-xs font-medium uppercase tracking-wider text-gray-400">Kinh phí sản xuất</p>
                      <p className="text-sm text-white">{formatUsdCurrency(movie.budget)}</p>
                    </div>
                  )}
                  {movie.revenue > 0 && (
                    <div>
                      <p className="mb-1 text-xs font-medium uppercase tracking-wider text-gray-400">Doanh thu toàn cầu</p>
                      <p className="text-sm text-[#F6C453] font-semibold">{formatUsdCurrency(movie.revenue)}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === "cast" && (
              <div className="space-y-5">
                {/* ĐẠO DIỄN */}
                <div className="rounded-2xl border border-[#2B3444] bg-[#171D29] p-5">
                  <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F6C453]">
                    <Film className="h-4 w-4" />
                    <span>Đạo diễn</span>
                  </h3>
                  <div className="flex items-center gap-3 rounded-xl border border-[#2B3444] bg-[#0D1017]/60 p-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-white/80">
                      <User className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">{director}</p>
                      <p className="text-xs text-gray-400">Đạo diễn chính</p>
                    </div>
                  </div>
                </div>

                {/* DIỄN VIÊN */}
                <div className="rounded-2xl border border-[#2B3444] bg-[#171D29] p-5">
                  <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F6C453]">
                    <Users className="h-4 w-4" />
                    <span>Diễn viên chính</span>
                  </h3>
                  {mainCast.length === 0 ? (
                    <p className="py-6 text-center text-sm text-gray-400">Đang cập nhật danh sách diễn viên…</p>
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
                              {actor.character ? `Vai ${actor.character}` : "Diễn viên"}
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
                {/* Reviews List */}
                {reviews.length === 0 ? (
                  <div className="rounded-2xl border border-[#2B3444] bg-[#171D29] p-8 text-center">
                    <MessageSquare className="mx-auto mb-2.5 h-8 w-8 text-[#F6C453]" />
                    <p className="text-sm text-gray-300">Chưa có đánh giá nào cho bộ phim này. Hãy là người đầu tiên chia sẻ cảm nhận!</p>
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
                  <h3 className="mb-3 text-sm font-semibold text-white">Viết đánh giá của bạn</h3>
                  
                  <input
                    type="text"
                    placeholder="Tên hiển thị"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="mb-3 w-full rounded-xl border border-[#2B3444] bg-[#0D1017] px-3.5 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-[#F6C453]"
                  />

                  <textarea
                    placeholder="Chia sẻ cảm nhận về nội dung, diễn xuất, kỹ xảo..."
                    value={newReview}
                    onChange={(e) => setNewReview(e.target.value)}
                    rows="3"
                    className="mb-3 w-full resize-none rounded-xl border border-[#2B3444] bg-[#0D1017] px-3.5 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-[#F6C453]"
                  />

                  {/* Star Rating */}
                  <div className="mb-4 flex items-center gap-3">
                    <span className="text-xs text-gray-400">Mức điểm:</span>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          type="button"
                          key={star}
                          aria-label={`Chấm ${star} sao`}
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
                    Gửi đánh giá
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

     
        {/* TRAILER MODAL - POPUP TO CHẤT LƯỢNG CAO */}
{/* TRAILER MODAL - FIX VỠ NÉT */}
{showTrailer && trailer && (
  <div className="fixed inset-0 bg-black/95 backdrop-blur-md flex items-center justify-center z-50" onClick={() => setShowTrailer(false)}>
    <div className="relative w-[95%] max-w-6xl bg-black rounded-2xl overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
      <button
        onClick={() => setShowTrailer(false)}
        className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-black/60 hover:bg-red-600 text-white text-xl flex items-center justify-center transition-all duration-300 backdrop-blur-sm"
      >
        ✕
      </button>
      
      {/* Video Player - FIX VỠ NÉT */}
      <div className="relative w-full" style={{ paddingBottom: '56.25%' }}> {/* Tỉ lệ 16:9 */}
        <iframe
          className="absolute top-0 left-0 w-full h-full"
          src={`https://www.youtube.com/embed/${trailer}?autoplay=1&rel=0&modestbranding=1&showinfo=0&controls=1&vq=hd1080&quality=high&hd=1`}
          title="Movie Trailer"
          allowFullScreen
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          style={{ border: 'none', objectFit: 'contain' }}
        />
      </div>
      
      <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent">
        <p className="text-white font-semibold">{movie?.title}</p>
        <p className="text-gray-300 text-sm">Trailer chính thức - Chất lượng HD</p>
      </div>
    </div>
  </div>
)}
    </div>
  );
  
}


export default MovieDetail;
