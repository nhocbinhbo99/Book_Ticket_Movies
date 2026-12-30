import { useCallback, useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import { getBannerMovies } from "../services/movies";
import { useLanguage } from "../context/LanguageContext";

function Banner() {
  const [movies, setMovies] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [nextIndex, setNextIndex] = useState(1);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [direction, setDirection] = useState("next");
  const intervalRef = useRef(null);
  const { t, tmdbLang } = useLanguage();

  useEffect(() => {
    let ignore = false;
    const fetchBanner = async () => {
      const data = await getBannerMovies(tmdbLang);
      if (!ignore) {
        setMovies(Array.isArray(data) ? data : []);
      }
    };
    fetchBanner();
    return () => {
      ignore = true;
    };
  }, [tmdbLang]);

  const stopAutoSlide = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
  }, []);

  const handleNext = useCallback(() => {
    setDirection("next");
    setNextIndex((prev) => (prev + 1) % movies.length);
    setIsTransitioning(true);
  }, [movies.length]);

  const startAutoSlide = useCallback(() => {
    stopAutoSlide();
    intervalRef.current = setInterval(() => {
      if (!isTransitioning) {
        handleNext();
      }
    }, 5000);
  }, [stopAutoSlide, handleNext, isTransitioning]);

  // Auto slide
  useEffect(() => {
    if (movies.length === 0) return;

    startAutoSlide();
    return () => stopAutoSlide();
  }, [movies.length, startAutoSlide, stopAutoSlide]);

  const handlePrev = useCallback(() => {
    setDirection("prev");
    setNextIndex((prev) => (prev - 1 + movies.length) % movies.length);
    setIsTransitioning(true);
  }, [movies.length]);

  const goToSlide = useCallback(
    (index) => {
      if (index === currentIndex) return;
      setDirection(index > currentIndex ? "next" : "prev");
      setNextIndex(index);
      setIsTransitioning(true);
    },
    [currentIndex],
  );

  // Transition handler
  useEffect(() => {
    if (!isTransitioning) return;

    const transitionTimer = setTimeout(() => {
      setCurrentIndex(nextIndex);
      const resetTimer = setTimeout(() => {
        setIsTransitioning(false);
        startAutoSlide();
      }, 100);
      return () => clearTimeout(resetTimer);
    }, 800);

    return () => clearTimeout(transitionTimer);
  }, [isTransitioning, nextIndex, startAutoSlide]);

  if (movies.length === 0) return null;

  const safeCurrentIndex = currentIndex % movies.length;
  const safeNextIndex = nextIndex % movies.length;
  const currentMovie = movies[safeCurrentIndex];
  const nextMovie = movies[safeNextIndex];

  return (
    <div className="relative h-[460px] w-full overflow-hidden bg-[#0D1017] sm:h-[520px]">
      {/* Main Container */}
      <div className="relative h-full w-full">
        {/* Current Slide */}
        <div
          className={`absolute inset-0 transition-all duration-1000 ease-in-out ${
            isTransitioning && direction === "next"
              ? "animate-slideOutLeft"
              : isTransitioning && direction === "prev"
              ? "animate-slideOutRight"
              : ""
          }`}
        >
          <img
            src={`https://image.tmdb.org/t/p/original${currentMovie.backdrop_path}`}
            alt={currentMovie.title}
            className="h-full w-full object-cover"
          />
        </div>

        {/* Next Slide */}
        {isTransitioning && (
          <div
            className={`absolute inset-0 ${
              direction === "next"
                ? "animate-slideInRight"
                : "animate-slideInLeft"
            }`}
          >
            <img
              src={`https://image.tmdb.org/t/p/original${nextMovie.backdrop_path}`}
              alt={nextMovie.title}
              className="h-full w-full object-cover"
            />
          </div>
        )}

        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0D1017] via-[#0D1017]/75 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0D1017] via-transparent to-transparent" />
      </div>

      {/* Content */}
      <div className="absolute inset-0 z-20 flex items-center px-12 text-white sm:px-16">
        <div
          className={`max-w-xl transition-all delay-200 duration-700 ${
            isTransitioning ? "animate-fadeOut" : "animate-fadeIn"
          }`}
        >
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0D1017]/75 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-white/90 backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-[#F6C453]" />
            <span>{t("banner.badge")}</span>
          </div>

          <h1 className="mb-3 text-2xl font-bold leading-tight drop-shadow-xl sm:text-4xl md:text-5xl">
            {currentMovie.title}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {currentMovie.vote_average > 0 && (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#0D1017]/75 px-2.5 py-1 text-xs backdrop-blur-md">
                <svg className="h-3.5 w-3.5 text-[#F6C453]" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
                <span className="font-semibold tabular-nums text-white">
                  {currentMovie.vote_average.toFixed(1)}
                </span>
                <span className="text-white/45">/10</span>
              </div>
            )}

            {currentMovie.release_date && (
              <div className="rounded-full border border-white/10 bg-[#0D1017]/75 px-2.5 py-1 text-xs font-medium tabular-nums text-white/85 backdrop-blur-md">
                {new Date(currentMovie.release_date).getFullYear()}
              </div>
            )}

            {currentMovie.runtime > 0 && (
              <div className="rounded-full bg-black/60 px-2.5 py-1 text-xs backdrop-blur-sm">
                {t("common.minutesOnly", { mins: currentMovie.runtime })}
              </div>
            )}
          </div>

          <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-gray-200 drop-shadow-md sm:line-clamp-3">
            {currentMovie.overview}
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              to={`/movie/ticketbooking/${currentMovie.id}`}
              className="rounded-full bg-[#F6C453] px-6 py-2.5 text-sm font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e]"
            >
              {t("banner.viewShowtimes")}
            </Link>

            <Link
              to={`/movie/${currentMovie.id}`}
              className="rounded-full border border-white/60 bg-black/30 px-6 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white hover:text-[#0D1017]"
            >
              {t("banner.movieDetails")}
            </Link>
          </div>
        </div>
      </div>

      {/* Navigation Arrows */}
      <button
        type="button"
        aria-label={t("banner.prevAria")}
        onClick={handlePrev}
        onMouseEnter={stopAutoSlide}
        onMouseLeave={startAutoSlide}
        className="group absolute left-3 top-1/2 z-30 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm transition hover:bg-black/80 sm:left-5"
      >
        <svg className="h-5 w-5 transition-transform group-hover:-translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      <button
        type="button"
        aria-label={t("banner.nextAria")}
        onClick={handleNext}
        onMouseEnter={stopAutoSlide}
        onMouseLeave={startAutoSlide}
        className="group absolute right-3 top-1/2 z-30 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm transition hover:bg-black/80 sm:right-5"
      >
        <svg className="h-5 w-5 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </button>

      {/* Progress Bar */}
      <div className="absolute bottom-0 left-0 right-0 z-30 h-1 bg-white/20">
        <div
          className="linear h-full bg-[#F6C453] transition-all duration-[5000ms]"
          style={{
            width: isTransitioning ? "0%" : "100%",
            transition: isTransitioning ? "none" : "width 5000ms linear",
          }}
        />
      </div>

      {/* Dots */}
      <div className="absolute bottom-5 left-1/2 z-30 flex -translate-x-1/2 gap-2">
        {movies.map((_, index) => (
          <button
            type="button"
            key={index}
            aria-label={t("banner.slideAria", { index: index + 1 })}
            onClick={() => goToSlide(index)}
            onMouseEnter={stopAutoSlide}
            onMouseLeave={startAutoSlide}
            className="group relative p-1"
          >
            <div
              className={`h-1.5 rounded-full transition-all duration-300 ${
                index === safeCurrentIndex
                  ? "w-6 bg-[#F6C453]"
                  : "w-1.5 bg-white/50 group-hover:bg-white/80"
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

export default Banner;
