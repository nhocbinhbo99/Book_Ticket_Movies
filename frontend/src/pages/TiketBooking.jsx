import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Star } from "lucide-react";
import { io } from "socket.io-client";
import LegendItems from "../components/LegendItems";
import PaymentPopup from "../components/PaymentPopup";
import SeatRealtime from "../components/SeatRealtime";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { getMovieDetail } from "../services/movies";
import {
  generateShowtimes,
  getShowtimeSeats,
  getShowtimes,
} from "../services/showtimes";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.VITE_API_URL
    ? import.meta.env.VITE_API_URL.replace(/\/api\/?$/, "")
    : "") ||
  (typeof window !== "undefined" ? window.location.origin : "");

const MAX_SHOWTIMES_PER_DATE = 9;
const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000;

const getDateKey = (date = new Date()) => {
  const shifted = new Date(date.getTime() + VIETNAM_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const day = String(shifted.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const parseDateKey = (dateKey) => new Date(`${dateKey}T12:00:00+07:00`);

const formatDateLabel = (dateKey, locale = "vi-VN") =>
  parseDateKey(dateKey).toLocaleDateString(locale, {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    timeZone: "Asia/Ho_Chi_Minh",
  });

const formatFullDate = (dateKey, locale = "vi-VN") =>
  parseDateKey(dateKey).toLocaleDateString(locale, {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Ho_Chi_Minh",
  });

const formatShowtimeText = (showtime, locale = "vi-VN") => {
  if (!showtime) return "";
  return `${showtime.startTimeLabel} - ${showtime.endTimeLabel}, ${formatFullDate(showtime.date, locale)}`;
};

function buildDateOptions(showtimes, locale = "vi-VN") {
  const todayKey = getDateKey(new Date());
  const [year, month, day] = todayKey.split("-").map(Number);
  const upcomingKeys = new Set();

  for (let index = 0; index < 7; index += 1) {
    const dt = new Date(Date.UTC(year, month - 1, day + index, 12, 0, 0));
    const y = dt.getUTCFullYear();
    const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
    const d = String(dt.getUTCDate()).padStart(2, "0");
    upcomingKeys.add(`${y}-${m}-${d}`);
  }

  for (const showtime of showtimes) {
    if (showtime.date && showtime.date >= todayKey) {
      upcomingKeys.add(showtime.date);
    }
  }

  return Array.from(upcomingKeys)
    .sort()
    .slice(0, 7)
    .map((dateKey) => ({
      dateKey,
      label: formatDateLabel(dateKey, locale),
      isToday: dateKey === todayKey,
    }));
}

function buildSeatData(showtimeSeats) {
  if (!showtimeSeats?.room) return null;

  return {
    ...showtimeSeats.room,
    showtimeId: showtimeSeats.showtimeId,
    soldSeats: showtimeSeats.soldSeats || [],
  };
}

function getSeatType(rowLabel, roomLayout) {
  if ((roomLayout?.coupleRows || []).includes(rowLabel)) return "COUPLE";
  if ((roomLayout?.vipRows || []).includes(rowLabel)) return "VIP";
  return "STANDARD";
}

function getSeatPrice(seatType, roomLayout) {
  const prices = roomLayout?.prices || {};

  if (seatType === "COUPLE") return Number(prices.couple) || 0;
  if (seatType === "VIP") return Number(prices.vip) || 0;
  return Number(prices.standard) || 0;
}

function buildSelectedSeatDetails(roomLayout, selectedSeats) {
  if (!roomLayout) return [];

  return selectedSeats.map((seatCode) => {
    const rowLabel = seatCode.charAt(0);
    const seatType = getSeatType(rowLabel, roomLayout);

    return {
      seatCode,
      seatType,
      price: getSeatPrice(seatType, roomLayout),
    };
  });
}

export default function TicketBooking() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { t, locale, tmdbLang, formatCurrency, translateSeatType } = useLanguage();
  const [movie, setMovie] = useState(null);
  const [movieError, setMovieError] = useState(false);
  const [showtimes, setShowtimes] = useState([]);
  const [showtimeError, setShowtimeError] = useState(false);
  const [isLoadingShowtimes, setIsLoadingShowtimes] = useState(false);
  const [showtimeSeats, setShowtimeSeats] = useState(null);
  const [seatError, setSeatError] = useState(false);
  const [isLoadingSeats, setIsLoadingSeats] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() =>
    getDateKey(new Date()),
  );
  const [selectedShowtimeId, setSelectedShowtimeId] = useState("");
  const [selectedSeat, setSelectedSeat] = useState([]);
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [heldSeats, setHeldSeats] = useState(new Map());
  const [showtimeReloadKey, setShowtimeReloadKey] = useState(0);
  const [seatReloadKey, setSeatReloadKey] = useState(0);
  const showtimeCacheRef = useRef(new Map());
  const generatedMoviesRef = useRef(new Set());
  const socketRef = useRef(null);
  const selectedShowtimeIdRef = useRef("");
  const movieRef = useRef(null);

  useEffect(() => {
    movieRef.current = movie;
  }, [movie]);

  useEffect(() => {
    selectedShowtimeIdRef.current = selectedShowtimeId;
  }, [selectedShowtimeId]);

  const { user: authUser } = useAuth();

  // Match backend JWT user id when signed in, or keep a stable guest id for this tab session
  const currentUserId = useMemo(() => {
    const loggedInId = authUser?.id || authUser?._id;
    if (loggedInId) return String(loggedInId);

    if (typeof window !== "undefined") {
      try {
        const key = "tf_guest_socket_id";
        let guestId = window.sessionStorage.getItem(key);
        if (!guestId) {
          guestId = "guest_" + Math.random().toString(36).slice(2, 11);
          window.sessionStorage.setItem(key, guestId);
        }
        return guestId;
      } catch {
        // Fallback when sessionStorage is unavailable
      }
    }

    return "guest_session";
  }, [authUser]);

  useEffect(() => {
    // Initialize socket against backend server URL
    const socket = io(SOCKET_URL);
    socketRef.current = socket;

    socket.on("connect", () => {
      if (selectedShowtimeIdRef.current) {
        socket.emit("join:showtime", {
          showtimeId: selectedShowtimeIdRef.current,
          userId: currentUserId,
        });
      }
    });

    socket.on("seat:initial_held", (seats) => {
      setHeldSeats(() => {
        const newMap = new Map();
        (seats || []).forEach((seat) => {
          newMap.set(seat.seatCode, { userId: seat.userId, expiresAt: seat.expiresAt });
        });
        return newMap;
      });
    });

    socket.on("seat:held", ({ seatCode, userId, expiresAt, showtimeId }) => {
      if (showtimeId === selectedShowtimeIdRef.current) {
        setHeldSeats((prev) => {
          const newMap = new Map(prev);
          newMap.set(seatCode, { userId, expiresAt });
          return newMap;
        });
      }
    });

    socket.on("seat:released", ({ seatCode, showtimeId }) => {
      if (showtimeId === selectedShowtimeIdRef.current) {
        setHeldSeats((prev) => {
          const newMap = new Map(prev);
          newMap.delete(seatCode);
          return newMap;
        });
      }
    });

    socket.on("seat:sold", ({ seats, showtimeId }) => {
      if (showtimeId === selectedShowtimeIdRef.current) {
        setHeldSeats((prev) => {
          const newMap = new Map(prev);
          seats.forEach((seatCode) => newMap.delete(seatCode));
          return newMap;
        });

        setSelectedSeat((prev) => prev.filter((seatCode) => !seats.includes(seatCode)));

        setShowtimeSeats((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            soldSeats: [...new Set([...(prev.soldSeats || []), ...seats])],
          };
        });
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [currentUserId]);

  useEffect(() => {
    let ignore = false;

    const fetchMovie = async () => {
      try {
        const data = await getMovieDetail(id, tmdbLang);
        if (!ignore) {
          setMovie(data);
          setMovieError(false);
        }
      } catch (error) {
        console.error("Error fetching movie:", error);
        if (!ignore) setMovieError(true);
      }
    };

    fetchMovie();

    return () => {
      ignore = true;
    };
  }, [id, tmdbLang]);

  useEffect(() => {
    if (!id) return undefined;
    const controller = new AbortController();
    const cacheKey = `${id}:upcoming`;
    const cachedShowtimes = showtimeReloadKey === 0 ? showtimeCacheRef.current.get(cacheKey) : null;

    if (cachedShowtimes) {
      setShowtimes(cachedShowtimes);
      setShowtimeError(false);
      setIsLoadingShowtimes(false);
      setSelectedDate((currentDate) => {
        if (cachedShowtimes.some((showtime) => showtime.date === currentDate)) {
          return currentDate;
        }

        return cachedShowtimes[0]?.date || currentDate;
      });
      return undefined;
    }

    const fetchShowtimes = async () => {
      setIsLoadingShowtimes(true);
      setShowtimeError(false);
      setShowtimes([]);

      try {
        let data = await getShowtimes(
          { movieId: id },
          { signal: controller.signal },
        );
        let nextShowtimes = Array.isArray(data) ? data : [];

        if (
          nextShowtimes.length === 0 &&
          !generatedMoviesRef.current.has(id)
        ) {
          generatedMoviesRef.current.add(id);
          const currentMovie = movieRef.current;
          await generateShowtimes(
            {
              movieId: id,
              days: 7,
              durationMinutes: currentMovie?.runtime,
              metadata: currentMovie
                ? {
                    title: currentMovie.title,
                    poster: currentMovie.poster_path,
                    poster_path: currentMovie.poster_path,
                    releaseDate: currentMovie.release_date,
                    rating: currentMovie.vote_average,
                    durationMinutes: currentMovie.runtime,
                  }
                : undefined,
            },
            { signal: controller.signal },
          );

          data = await getShowtimes(
            { movieId: id },
            { signal: controller.signal },
          );
          nextShowtimes = Array.isArray(data) ? data : [];
        }

        if (controller.signal.aborted) return;

        if (nextShowtimes.length > 0) {
          showtimeCacheRef.current.set(cacheKey, nextShowtimes);
        }
        setShowtimes(nextShowtimes);
        setSelectedDate((currentDate) => {
          if (nextShowtimes.some((showtime) => showtime.date === currentDate)) {
            return currentDate;
          }

          return nextShowtimes[0]?.date || currentDate;
        });
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Error fetching showtimes:", error);
        setShowtimeError(true);
      } finally {
        if (!controller.signal.aborted) setIsLoadingShowtimes(false);
      }
    };

    fetchShowtimes();

    return () => {
      controller.abort();
    };
  }, [id, showtimeReloadKey]);

  const dateOptions = useMemo(
    () => buildDateOptions(showtimes, locale),
    [showtimes, locale],
  );

  const showtimesForDate = useMemo(
    () => showtimes.filter((showtime) => showtime.date === selectedDate),
    [selectedDate, showtimes],
  );

  const availableShowtimes = useMemo(
    () =>
      showtimesForDate
        .slice()
        .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
        .slice(0, MAX_SHOWTIMES_PER_DATE),
    [showtimesForDate],
  );

  const selectedShowtime = useMemo(
    () =>
      showtimes.find((showtime) => showtime.id === selectedShowtimeId) || null,
    [selectedShowtimeId, showtimes],
  );

  const activeSeatData = useMemo(
    () => buildSeatData(showtimeSeats),
    [showtimeSeats],
  );

  const selectedSeatDetails = useMemo(
    () => buildSelectedSeatDetails(activeSeatData, selectedSeat),
    [activeSeatData, selectedSeat],
  );

  const totalPrice = useMemo(
    () => selectedSeatDetails.reduce((sum, seat) => sum + seat.price, 0),
    [selectedSeatDetails],
  );

  useEffect(() => {
    setSelectedShowtimeId("");
  }, [selectedDate]);

  useEffect(() => {
    setSelectedSeat([]);
    setShowtimeSeats(null);
    setSeatError(false);
    setHeldSeats(new Map());

    if (!selectedShowtimeId) {
      setIsLoadingSeats(false);
      return undefined;
    }

    if (socketRef.current) {
      socketRef.current.emit("join:showtime", {
        showtimeId: selectedShowtimeId,
        userId: currentUserId,
      });
    }

    const controller = new AbortController();

    const fetchShowtimeSeats = async () => {
      setIsLoadingSeats(true);

      try {
        const data = await getShowtimeSeats(selectedShowtimeId, {
          signal: controller.signal,
        });

        if (!controller.signal.aborted) {
          setShowtimeSeats(data);
          if (Array.isArray(data?.heldSeats)) {
            setHeldSeats(() => {
              const map = new Map();
              data.heldSeats.forEach((seat) => {
                map.set(seat.seatCode, {
                  userId: seat.userId,
                  expiresAt: seat.expiresAt,
                });
              });
              return map;
            });
          }
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Error fetching showtime seats:", error);
        setSeatError(true);
      } finally {
        if (!controller.signal.aborted) setIsLoadingSeats(false);
      }
    };

    fetchShowtimeSeats();

    return () => {
      controller.abort();
    };
  }, [selectedShowtimeId, currentUserId, seatReloadKey]);

  if (movieError) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-3xl items-center justify-center px-6 text-white">
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-8 text-center">
          <h1 className="text-2xl font-bold">{t("booking.errorTitle")}</h1>
          <p className="mt-3 text-white/70">{t("booking.movieLoadError")}</p>
          <button
            type="button"
            onClick={() => navigate("/movie")}
            className="mt-6 rounded-xl bg-white px-5 py-3 font-semibold text-[#4F46E5]"
          >
            {t("booking.backToMovies")}
          </button>
        </div>
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-white">
        <div className="text-center">
          <div className="mx-auto mb-4 h-14 w-14 animate-spin rounded-full border-b-2 border-t-2 border-yellow-500" />
          <p>{t("booking.loadingMovie")}</p>
        </div>
      </div>
    );
  }

  const canOpenPayment = !!selectedShowtime && !!activeSeatData && selectedSeat.length > 0;
  const selectedShowtimeText = formatShowtimeText(selectedShowtime, locale);
  const selectedRoomName =
    activeSeatData?.roomName ||
    selectedShowtime?.roomName ||
    selectedShowtime?.screenName ||
    selectedShowtime?.room?.name ||
    "";
  const selectedScreenId =
    activeSeatData?.screenId || selectedShowtime?.screenId || "";
  const selectedCinemaName =
    activeSeatData?.cinemaName || selectedShowtime?.cinema?.name || "";
  const selectedCinemaId =
    activeSeatData?.cinemaId || selectedShowtime?.cinemaId || "";

  return (
    <>
      <div className="relative mx-auto max-w-7xl overflow-x-clip px-4 pb-24 sm:px-6 lg:pb-12">
        <div className="relative flex flex-col items-center gap-6 overflow-hidden rounded-b-2xl border border-white/10 bg-[#171D29]/90 px-4 py-7 sm:min-h-[300px] sm:flex-row sm:gap-8 sm:px-6 sm:py-9">
          {movie.backdrop_path && (
            <div
              className="absolute inset-0 bg-cover bg-center opacity-20"
              style={{
                backgroundImage: `url(https://image.tmdb.org/t/p/original${movie.backdrop_path})`,
              }}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D1017] via-[#0D1017]/65 to-transparent sm:bg-gradient-to-r" />

          <img
            src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`}
            alt={movie.title}
            className="relative z-10 w-[150px] shrink-0 rounded-2xl shadow-xl sm:w-[200px]"
          />

          <div className="relative z-10 min-w-0 text-center text-white sm:text-left">
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.28em] text-[#F6C453]">
              {t("booking.kicker")}
            </p>
            <h1 className="max-w-3xl text-2xl font-bold leading-tight sm:text-4xl">
              {movie.title}
            </h1>
            <div className="mt-4 flex flex-wrap justify-center gap-2.5 text-sm text-white/85 sm:justify-start">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5">
                {movie.vote_average > 0 ? (
                  <>
                    <Star className="h-3.5 w-3.5 fill-[#F6C453] text-[#F6C453]" />
                    <span className="font-semibold tabular-nums text-white">
                      {movie.vote_average.toFixed(1)}
                    </span>
                    <span className="text-white/45">/10</span>
                  </>
                ) : (
                  <span className="text-white/60">{t("booking.noRating")}</span>
                )}
              </span>
              <span className="rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5">
                {movie.runtime
                  ? t("common.minutesOnly", { mins: movie.runtime })
                  : t("booking.durationFallback")}
              </span>
              <span className="rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5">
                {movie.release_date
                  ? new Date(movie.release_date).getFullYear()
                  : t("common.updating")}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-5 grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0 space-y-5">
            <section className="min-w-0 rounded-2xl border border-[#2B3444] bg-[#171D29] p-4 text-white sm:p-5">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold sm:text-2xl">
                    {t("booking.selectShowtimeHeading")}
                  </h2>
                </div>
                {isLoadingShowtimes && (
                  <span className="rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-xs font-medium text-white/80">
                    {t("booking.loadingShowtimes")}
                  </span>
                )}
              </div>

              {showtimeError ? (
                <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-100 sm:flex-row sm:items-center">
                  <span>{t("booking.showtimeError")}</span>
                  <button
                    type="button"
                    onClick={() => {
                      showtimeCacheRef.current.delete(`${id}:upcoming`);
                      generatedMoviesRef.current.delete(id);
                      setShowtimeReloadKey((k) => k + 1);
                    }}
                    className="shrink-0 rounded-lg bg-[#F6C453] px-4 py-2 text-xs font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e]"
                  >
                    {t("common.retry")}
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="flex gap-3 overflow-x-auto pb-2">
                    {dateOptions.map((option) => {
                      const active = selectedDate === option.dateKey;

                      return (
                        <button
                          type="button"
                          key={option.dateKey}
                          onClick={() => setSelectedDate(option.dateKey)}
                          className={`min-w-[120px] rounded-xl border px-4 py-3 text-left transition ${
                            active
                              ? "border-yellow-400 bg-yellow-400 text-black"
                              : "border-white/10 bg-white/5 text-white hover:bg-white/10"
                          }`}
                        >
                          <span className="block text-xs font-semibold uppercase opacity-70">
                            {option.isToday ? t("booking.today") : t("booking.day")}
                          </span>
                          <span className="mt-1 block font-bold">
                            {option.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {isLoadingShowtimes && availableShowtimes.length === 0 ? (
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      {Array.from({ length: 6 }).map((_, index) => (
                        <ShowtimeSkeleton key={index} />
                      ))}
                    </div>
                  ) : availableShowtimes.length === 0 ? (
                    <div className="rounded-xl border border-white/10 bg-white/5 p-5 text-center text-white/65">
                      {showtimes.length === 0
                        ? t("booking.noShowtimesMovie")
                        : t("booking.noShowtimesDate")}
                    </div>
                  ) : (
                    <div>
                      <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-white/45">
                        {t("booking.showtimesLabel")}
                      </p>
                      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {availableShowtimes.map((showtime) => {
                          const disabled = showtime.status !== "ACTIVE";
                          const active = selectedShowtimeId === showtime.id;

                          return (
                            <button
                              type="button"
                              key={showtime.id}
                              disabled={disabled}
                              onClick={() => setSelectedShowtimeId(showtime.id)}
                              className={`rounded-xl border p-4 text-left transition ${
                                active
                                  ? "border-yellow-400 bg-yellow-400 text-black"
                                  : disabled
                                  ? "cursor-not-allowed border-white/10 bg-gray-600/20 text-white/35"
                                  : "border-white/10 bg-white/5 text-white hover:border-yellow-400/60 hover:bg-white/10"
                              }`}
                            >
                              <span className="block text-xl font-bold">
                                {showtime.startTimeLabel}-{showtime.endTimeLabel}
                              </span>
                              <span className="mt-2 block text-xs opacity-75">
                                {showtime.roomName ||
                                  showtime.room?.name ||
                                  showtime.screenName ||
                                  t("booking.roomFallback")}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>

            <section className="min-w-0 rounded-2xl border border-[#2B3444] bg-[#171D29] p-4 sm:p-5">
              <div className="flex h-[84px] w-full items-center justify-center rounded-b-[48px] rounded-t-xl bg-gradient-to-b from-[#475569] to-[#171D29] sm:h-[100px]">
                <span className="text-sm font-semibold uppercase tracking-[0.35em] text-white/90 sm:text-base">
                  {t("booking.screenLabel")}
                </span>
              </div>

              <div className="mt-5 flex min-h-[340px] flex-col items-center justify-center gap-6 rounded-2xl bg-[#0D1017]/80 p-3 sm:p-5">
                {!selectedShowtime ? (
                  <div className="max-w-md py-12 text-center text-white/65">
                    <h3 className="text-lg font-bold text-white sm:text-xl">
                      {t("booking.selectShowtimeFirstTitle")}
                    </h3>
                    <p className="mt-2 text-sm">
                      {t("booking.selectShowtimeFirstDesc")}
                    </p>
                  </div>
                ) : isLoadingSeats ? (
                  <div className="py-12 text-center text-white/65">
                    <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-b-2 border-t-2 border-[#F6C453]" />
                    <p className="text-sm">{t("booking.loadingSeats")}</p>
                  </div>
                ) : seatError ? (
                  <div className="max-w-md space-y-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-center text-sm text-red-100">
                    <p>{t("booking.seatError")}</p>
                    <button
                      type="button"
                      onClick={() => setSeatReloadKey((k) => k + 1)}
                      className="rounded-lg bg-[#F6C453] px-4 py-2 text-xs font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e]"
                    >
                      {t("common.retry")}
                    </button>
                  </div>
                ) : activeSeatData ? (
                  <>
                    <div className="w-full min-w-0">
                      <SeatRealtime
                        setSelectedSeat={setSelectedSeat}
                        selectedSeat={selectedSeat}
                        cinemaData={activeSeatData}
                        heldSeats={heldSeats}
                        currentUserId={currentUserId}
                        onSeatHold={(seatCode) => {
                          if (socketRef.current) {
                            socketRef.current.emit("seat:hold", {
                              showtimeId: selectedShowtimeId,
                              seatCode,
                              userId: currentUserId,
                            });
                          }
                        }}
                        onSeatUnhold={(seatCode) => {
                          if (socketRef.current) {
                            socketRef.current.emit("seat:unhold", {
                              showtimeId: selectedShowtimeId,
                              seatCode,
                              userId: currentUserId,
                            });
                          }
                        }}
                      />
                    </div>
                    <div className="flex w-full flex-wrap items-center justify-center gap-x-5 gap-y-2.5 border-t border-[#2B3444] pt-4">
                      <LegendItems color="bg-[#F6C453]" label={t("booking.legendSelecting")} />
                      <LegendItems color="bg-slate-700" label={t("booking.legendSold")} />
                      <LegendItems
                        border
                        borderColor="border-emerald-500"
                        label={t("booking.legendStandard")}
                        price={
                          activeSeatData.prices?.standard
                            ? formatCurrency(activeSeatData.prices.standard)
                            : ""
                        }
                      />
                      <LegendItems
                        border
                        borderColor="border-rose-500"
                        label={t("booking.legendVip")}
                        price={
                          activeSeatData.prices?.vip
                            ? formatCurrency(activeSeatData.prices.vip)
                            : ""
                        }
                      />
                      <LegendItems
                        border
                        borderColor="border-pink-500"
                        label={t("booking.legendCouple")}
                        price={
                          activeSeatData.prices?.couple
                            ? formatCurrency(activeSeatData.prices.couple)
                            : ""
                        }
                      />
                      <LegendItems
                        border
                        borderColor="border-amber-400"
                        label={t("booking.legendHeld")}
                      />
                    </div>
                  </>
                ) : (
                  <div className="max-w-md text-center text-white/65">
                    <h3 className="text-xl font-bold text-white">
                      {t("booking.selectShowtimeFirstTitle")}
                    </h3>
                    <p className="mt-2">{t("booking.selectShowtimeSeatsAltDesc")}</p>
                  </div>
                )}
              </div>
            </section>
          </div>

          <aside className="min-w-0 rounded-2xl border border-[#2B3444] bg-[#171D29] p-5 text-white sm:p-6 lg:sticky lg:top-24 lg:self-start">
            <h2
              className="line-clamp-3 text-2xl font-bold leading-snug sm:text-3xl"
              title={movie.title}
            >
              {movie.title}
            </h2>

            <div className="mt-6 space-y-4 text-sm sm:text-base">
              <SummaryLine
                label={t("booking.summaryRoom")}
                value={selectedRoomName || t("common.notSelected")}
              />
              <SummaryLine
                label={t("booking.summaryDate")}
                value={
                  selectedShowtime
                    ? formatFullDate(selectedShowtime.date, locale)
                    : t("common.notSelected")
                }
              />
              <SummaryLine
                label={t("booking.summaryShowtime")}
                value={
                  selectedShowtime
                    ? `${selectedShowtime.startTimeLabel} - ${selectedShowtime.endTimeLabel}`
                    : t("common.notSelected")
                }
              />

              <div className="border-b border-white/15 pb-4">
                <p className="mb-2 font-semibold text-white/80">
                  {t("booking.summarySeats")}
                </p>
                <div className="max-h-24 overflow-y-auto rounded-lg bg-[#0D1017]/60 p-2.5">
                  {selectedSeat.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {selectedSeatDetails.map((seat) => (
                        <span
                          key={seat.seatCode}
                          className="rounded-md border border-white/15 bg-white/[0.06] px-2.5 py-1 text-xs font-semibold tabular-nums text-white"
                        >
                          {seat.seatCode} · {translateSeatType(seat.seatType)}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-white/60">{t("common.notSelected")}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 text-xl font-bold">
                <p>{t("booking.summaryTotal")}</p>
                <p className="text-[#F6C453]">{formatCurrency(totalPrice)}</p>
              </div>

              <div className="grid gap-3 pt-4">
                <button
                  type="button"
                  className="rounded-xl border border-[#2B3444] bg-white/5 px-6 py-3 font-medium text-white transition hover:bg-white/10"
                  onClick={() => navigate(`/movie/${movie.id}`)}
                >
                  {t("common.back")}
                </button>
                <button
                  type="button"
                  disabled={!canOpenPayment}
                  onClick={() => setIsPopupOpen(true)}
                  className={`rounded-xl px-6 py-3 font-semibold transition ${
                    canOpenPayment
                      ? "bg-[#F6C453] text-[#0D1017] hover:bg-[#f7cf6e]"
                      : "cursor-not-allowed bg-white/10 text-white/40"
                  }`}
                >
                  {t("booking.payNow")}
                </button>
                {!selectedShowtime && (
                  <p className="text-center text-xs text-white/60">
                    {t("booking.selectShowtimeHint")}
                  </p>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Mobile sticky bottom summary bar when seats are selected */}
      {selectedSeat.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#2B3444] bg-[#0D1017]/95 px-4 py-3 backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-xs text-white/70">
                {t("booking.mobileSeatsPrefix", { count: selectedSeat.length })}{" "}
                {selectedSeat.join(", ")}
              </p>
              <p className="text-base font-bold text-[#F6C453]">
                {formatCurrency(totalPrice)}
              </p>
            </div>
            <button
              type="button"
              disabled={!canOpenPayment}
              onClick={() => setIsPopupOpen(true)}
              className="shrink-0 rounded-xl bg-[#F6C453] px-5 py-2.5 text-sm font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e]"
            >
              {t("booking.payNow")}
            </button>
          </div>
        </div>
      )}

      <PaymentPopup
        isOpen={isPopupOpen}
        onClose={() => setIsPopupOpen(false)}
        onConfirm={({ paymentMethod }) => {
          setIsPopupOpen(false);

          navigate("/payment", {
            state: {
              movieId: movie.id,
              movieTitle: movie.title,
              poster: movie.poster_path,
              showtimeId: selectedShowtime.id,
              cinemaName: selectedCinemaName,
              cinemaId: selectedCinemaId,
              screenId: selectedScreenId,
              roomName: selectedRoomName,
              showtime: selectedShowtimeText,
              showtimeDate: formatFullDate(selectedShowtime.date, locale),
              showtimeTime: `${selectedShowtime.startTimeLabel} - ${selectedShowtime.endTimeLabel}`,
              selectedSeats: selectedSeat,
              seatDetails: selectedSeatDetails,
              totalPrice,
              paymentMethod,
            },
          });
        }}
        movieTitle={movie.title}
        cinemaName={selectedCinemaName}
        roomName={selectedRoomName}
        showtime={selectedShowtimeText}
        selectedSeats={selectedSeat}
        totalPrice={totalPrice}
      />
    </>
  );
}

function SummaryLine({ label, value }) {
  return (
    <div className="grid grid-cols-2 gap-4 border-b border-white/20 pb-3">
      <p className="font-semibold text-white/80">{label}</p>
      <p className="text-right">{value}</p>
    </div>
  );
}

function ShowtimeSkeleton() {
  return (
    <div className="h-[86px] animate-pulse rounded-xl border border-white/10 bg-white/5 p-4">
      <div className="h-5 w-20 rounded bg-white/15" />
      <div className="mt-3 h-4 w-32 rounded bg-white/10" />
    </div>
  );
}
