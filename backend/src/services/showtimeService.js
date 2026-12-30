import mongoose from "mongoose";
import Cinema from "../models/Cinema.js";
import Movie from "../models/Movie.js";
import Room from "../models/Room.js";
import SeatTemplate from "../models/SeatTemplate.js";
import Showtime from "../models/Showtime.js";
import {
  buildDefaultSeatTemplate,
  buildSeatTemplateFromLayout,
} from "../../utils/seatTemplateFactory.js";
import {
  getRoomLayoutForShowtime,
  getRoomLayouts,
  serializeRoomLayoutForShowtime,
} from "./roomLayoutService.js";

export const DEFAULT_SHOWTIME_DAYS = 7;
export const MAX_SHOWTIMES_PER_MOVIE_DATE = 9;
export const TARGET_SHOWTIMES_PER_MOVIE_DATE = 5;
export const MIN_DEMO_SHOWTIMES_PER_DATE = 4;

const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000;

const START_SLOTS = [
  "09:00",
  "10:30",
  "12:00",
  "14:00",
  "15:30",
  "17:00",
  "19:00",
  "20:30",
  "22:00",
];
const DEMO_FALLBACK_SLOTS = [
  "09:15",
  "09:45",
  "10:15",
  "11:00",
  "11:30",
  "12:30",
  "13:15",
  "13:45",
  "14:30",
  "15:00",
  "16:00",
  "16:30",
  "17:30",
  "18:00",
  "18:30",
  "19:30",
  "20:00",
  "21:00",
  "21:30",
  "22:15",
];
const BUFFER_MINUTES = 20;
const DEFAULT_DURATION_MINUTES = 120;
const DEFAULT_BASE_PRICE = 90000;
const DEFAULT_CINEMAS = [
  { name: "TicketFlix Cinema Hà Nội", address: "123 Đường Nguyễn Huệ, Hà Nội" },
];
const CINEMA_ROOMS_CACHE_TTL_MS = 5 * 60 * 1000;
const TMDB_FETCH_TIMEOUT_MS = 4000;
const inFlightGenerations = new Map();
let cinemaRoomsCache = null;
let cinemaRoomsInFlight = null;

function addMinutes(date, minutes) {
  return new Date(date.getTime() + minutes * 60 * 1000);
}

function toVietnamShiftedDate(date = new Date()) {
  const base = date instanceof Date ? date : new Date(date);
  return new Date(base.getTime() + VIETNAM_OFFSET_MS);
}

export function formatDateKey(date = new Date()) {
  const shifted = toVietnamShiftedDate(date);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const day = String(shifted.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatTimeLabel(date) {
  const shifted = toVietnamShiftedDate(date);
  return `${String(shifted.getUTCHours()).padStart(2, "0")}:${String(shifted.getUTCMinutes()).padStart(2, "0")}`;
}

export function getUpcomingDateKeys(
  days = DEFAULT_SHOWTIME_DAYS,
  baseDate = new Date(),
) {
  const safeDays = Math.min(Math.max(Number(days) || DEFAULT_SHOWTIME_DAYS, 1), 14);
  const startKey = formatDateKey(baseDate);
  const [year, month, day] = startKey.split("-").map(Number);
  const keys = [];

  for (let index = 0; index < safeDays; index += 1) {
    const dt = new Date(Date.UTC(year, month - 1, day + index, 12, 0, 0));
    const y = dt.getUTCFullYear();
    const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
    const d = String(dt.getUTCDate()).padStart(2, "0");
    keys.push(`${y}-${m}-${d}`);
  }

  return keys;
}

function buildDateAtSlot(dateKey, slot) {
  return new Date(`${dateKey}T${slot}:00+07:00`);
}

function hashString(value) {
  let hash = 0;
  const text = String(value);

  for (let index = 0; index < text.length; index += 1) {
    hash = (hash << 5) - hash + text.charCodeAt(index);
    hash |= 0;
  }

  return Math.abs(hash) || 1;
}

function createSeededRandom(seedValue) {
  let seed = hashString(seedValue);

  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

function shuffleWithSeed(items, seedValue) {
  const random = createSeededRandom(seedValue);
  const shuffled = [...items];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [
      shuffled[swapIndex],
      shuffled[index],
    ];
  }

  return shuffled;
}

function normalizeNumber(value) {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) && numberValue > 0 ? numberValue : null;
}

function getMovieDuration(movie, fallbackDuration) {
  return (
    normalizeNumber(fallbackDuration) ||
    normalizeNumber(movie?.adminOverride?.durationMinutes) ||
    normalizeNumber(movie?.adminOverride?.runtime) ||
    normalizeNumber(movie?.tmdbRaw?.durationMinutes) ||
    normalizeNumber(movie?.tmdbRaw?.runtime) ||
    normalizeNumber(movie?.tmdbRaw?.duration) ||
    DEFAULT_DURATION_MINUTES
  );
}

function normalizeMovieRaw(tmdbMovie, metadata = {}) {
  const durationMinutes =
    normalizeNumber(metadata.durationMinutes) ||
    normalizeNumber(tmdbMovie?.runtime);

  return {
    title: metadata.title || tmdbMovie?.title || tmdbMovie?.name || "",
    poster:
      metadata.poster || metadata.poster_path || tmdbMovie?.poster_path || null,
    poster_path:
      metadata.poster_path || metadata.poster || tmdbMovie?.poster_path || null,
    releaseDate:
      metadata.releaseDate ||
      metadata.release_date ||
      tmdbMovie?.release_date ||
      null,
    rating:
      normalizeNumber(metadata.rating) ||
      normalizeNumber(tmdbMovie?.vote_average) ||
      0,
    runtime: durationMinutes || DEFAULT_DURATION_MINUTES,
  };
}

async function fetchTmdbMovie(tmdbId) {
  const apiKey = process.env.TMDB_API_KEY || process.env.VITE_API_KEY;
  if (!apiKey || typeof fetch !== "function") return null;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TMDB_FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(
      `https://api.themoviedb.org/3/movie/${tmdbId}?api_key=${apiKey}&language=vi-VN`,
      { signal: controller.signal },
    );
    if (!res.ok) return null;
    return await res.json();
  } catch (error) {
    console.warn("Cannot sync TMDB movie for showtimes:", error.message);
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function ensureMovieForShowtimes(movieId, metadata = {}) {
  if (!movieId) return null;

  if (mongoose.Types.ObjectId.isValid(movieId)) {
    const movie = await Movie.findById(movieId);
    if (movie) return movie;
  }

  const tmdbId = Number(movieId);
  if (!Number.isInteger(tmdbId) || tmdbId <= 0) return null;

  let movie = await Movie.findOne({ tmdbId });
  const durationMinutes = normalizeNumber(metadata.durationMinutes);

  if (movie) {
    if (durationMinutes && !normalizeNumber(movie.tmdbRaw?.runtime)) {
      movie.tmdbRaw = {
        ...(movie.tmdbRaw || {}),
        runtime: durationMinutes,
      };
      await movie.save();
    }
    return movie;
  }

  const tmdbMovie = await fetchTmdbMovie(tmdbId);
  const tmdbRaw = normalizeMovieRaw(tmdbMovie, metadata);
  if (!tmdbRaw.title) tmdbRaw.title = `Movie ${tmdbId}`;

  try {
    movie = await Movie.create({
      tmdbId,
      source: "tmdb",
      tmdbRaw,
      isActive: true,
    });
  } catch (error) {
    if (error.code === 11000) {
      movie = await Movie.findOne({ tmdbId });
    } else {
      throw error;
    }
  }

  return movie;
}

export async function findMovieForShowtimes(movieId) {
  if (!movieId) return null;

  if (mongoose.Types.ObjectId.isValid(movieId)) {
    const movie = await Movie.findById(movieId)
      .select("_id tmdbId tmdbRaw")
      .lean();
    if (movie) return movie;
  }

  const tmdbId = Number(movieId);
  if (!Number.isInteger(tmdbId) || tmdbId <= 0) return null;

  return Movie.findOne({ tmdbId }).select("_id tmdbId tmdbRaw").lean();
}

async function ensureDemoMovies() {
  let movies = await Movie.find({ isActive: { $ne: false } }).sort({
    createdAt: 1,
  });
  if (movies.length > 0) return movies;

  const demoMovie = await Movie.create({
    source: "local",
    tmdbRaw: {
      title: "TicketFlix Demo Movie",
      poster: null,
      releaseDate: formatDateKey(new Date()),
      rating: 8,
      runtime: DEFAULT_DURATION_MINUTES,
    },
    isActive: true,
  });

  return [demoMovie];
}

export async function ensureCinemaRooms() {
  const now = Date.now();
  if (
    cinemaRoomsCache &&
    cinemaRoomsCache.expiresAt > now &&
    cinemaRoomsCache.value?.cinemas?.length > 0
  ) {
    return cinemaRoomsCache.value;
  }

  if (cinemaRoomsInFlight) {
    return cinemaRoomsInFlight;
  }

  cinemaRoomsInFlight = (async () => {
    const roomLayouts = getRoomLayouts();
    const defaultLayout = roomLayouts[0] || null;
    let defaultTemplate = await SeatTemplate.findOne({
      name: "DEFAULT_TEMPLATE",
    });
    if (!defaultTemplate) {
      defaultTemplate = await SeatTemplate.create(
        buildDefaultSeatTemplate(defaultLayout),
      );
    }

    let cinemas = await Cinema.find({}).sort({ createdAt: 1 });
    if (cinemas.length === 0) {
      cinemas = await Cinema.insertMany(DEFAULT_CINEMAS);
    }

    const templatesByRoomName = new Map();

    for (const layout of roomLayouts) {
      const templateName = `${layout.screenId}_TEMPLATE`;
      let template = await SeatTemplate.findOne({ name: templateName });

      if (!template) {
        template = await SeatTemplate.create(
          buildSeatTemplateFromLayout(layout, templateName),
        );
      }

      templatesByRoomName.set(layout.roomName, template);
    }

    const roomsByCinema = new Map();
    let totalRooms = 0;

    for (const cinema of cinemas) {
      let rooms = await Room.find({ cinemaId: cinema._id }).sort({ name: 1 });

      for (const layout of roomLayouts) {
        const template =
          templatesByRoomName.get(layout.roomName) || defaultTemplate;
        const existingRoom = rooms.find((room) => room.name === layout.roomName);

        if (!existingRoom) {
          const room = await Room.create({
            cinemaId: cinema._id,
            name: layout.roomName,
            seatTemplateId: template._id,
          });
          rooms.push(room);
          continue;
        }

        if (String(existingRoom.seatTemplateId) !== String(template._id)) {
          existingRoom.seatTemplateId = template._id;
          await existingRoom.save();
        }
      }

      rooms = await Room.find({ cinemaId: cinema._id }).sort({ name: 1 });
      totalRooms += rooms.length;
      roomsByCinema.set(String(cinema._id), rooms);
    }

    const result = { cinemas, roomsByCinema, template: defaultTemplate };
    if (cinemas.length > 0 && totalRooms > 0) {
      cinemaRoomsCache = {
        value: result,
        expiresAt: Date.now() + CINEMA_ROOMS_CACHE_TTL_MS,
      };
    }

    return result;
  })();

  try {
    return await cinemaRoomsInFlight;
  } finally {
    cinemaRoomsInFlight = null;
  }
}

function hasBufferedIntervalOverlap(intervals, startMs, endMs) {
  const blockedStartMs = startMs - BUFFER_MINUTES * 60 * 1000;
  const blockedEndMs = endMs + BUFFER_MINUTES * 60 * 1000;

  return intervals.some(
    (interval) =>
      interval.startMs < blockedEndMs && interval.endMs > blockedStartMs,
  );
}

function recordScheduledShowtime({
  movieIdStr,
  cinemaId,
  roomId,
  dateKey,
  slot,
  startTime,
  endTime,
  durationMinutes,
  roomIntervalsByRoomId,
  roomStartKeySet,
  movieDateSlotsMap,
  docsToInsert,
}) {
  const roomIdStr = String(roomId);
  const startMs = startTime.getTime();
  const endMs = endTime.getTime();

  roomStartKeySet.add(`${roomIdStr}:${startMs}`);

  if (!roomIntervalsByRoomId.has(roomIdStr)) {
    roomIntervalsByRoomId.set(roomIdStr, []);
  }
  roomIntervalsByRoomId.get(roomIdStr).push({ startMs, endMs });

  const movieDateKey = `${movieIdStr}:${dateKey}`;
  if (!movieDateSlotsMap.has(movieDateKey)) {
    movieDateSlotsMap.set(movieDateKey, new Set());
  }
  movieDateSlotsMap.get(movieDateKey).add(slot);

  docsToInsert.push({
    movieId: movieIdStr,
    cinemaId,
    roomId,
    date: dateKey,
    startTime,
    durationMinutes,
    endTime,
    basePrice: DEFAULT_BASE_PRICE,
    price: DEFAULT_BASE_PRICE,
    status: "ACTIVE",
  });
}

function scheduleDemoFallbackSlotInMemory({
  movie,
  dateKey,
  cinemas,
  roomsByCinema,
  usedSlots,
  roomIntervalsByRoomId,
  roomStartKeySet,
  movieDateSlotsMap,
  durationMinutes,
  docsToInsert,
}) {
  const allRooms = [];
  for (const cinema of cinemas) {
    const rooms = roomsByCinema.get(String(cinema._id)) || [];
    for (const room of rooms) {
      allRooms.push({ cinema, room });
    }
  }
  if (allRooms.length === 0) return { created: false };

  const fallbackSlots = shuffleWithSeed(
    [...START_SLOTS, ...DEMO_FALLBACK_SLOTS],
    `${movie._id}-${dateKey}-demo-slots`,
  );
  const shuffledRooms = shuffleWithSeed(
    allRooms,
    `${movie._id}-${dateKey}-demo-rooms`,
  );

  for (const offsetMinutes of [0, 1, 2, 3, 4]) {
    for (const baseSlot of fallbackSlots) {
      const [h, m] = baseSlot.split(":").map(Number);
      const totalMin = h * 60 + m + offsetMinutes;
      const slot = `${String(Math.floor(totalMin / 60)).padStart(2, "0")}:${String(totalMin % 60).padStart(2, "0")}`;
      if (usedSlots.has(slot)) continue;

      const startTime = buildDateAtSlot(dateKey, slot);
      const startMs = startTime.getTime();
      const endTime = addMinutes(startTime, durationMinutes);

      for (const { cinema, room } of shuffledRooms) {
        const key = `${String(room._id)}:${startMs}`;
        if (roomStartKeySet.has(key)) continue;

        recordScheduledShowtime({
          movieIdStr: String(movie._id),
          cinemaId: cinema._id,
          roomId: room._id,
          dateKey,
          slot,
          startTime,
          endTime,
          durationMinutes,
          roomIntervalsByRoomId,
          roomStartKeySet,
          movieDateSlotsMap,
          docsToInsert,
        });
        return { created: true, slot };
      }
    }
  }

  return { created: false };
}

function buildShowtimeCandidates({ cinemas, roomsByCinema, dateKey, movie }) {
  const roomCandidates = [];

  for (const cinema of cinemas) {
    const rooms = roomsByCinema.get(String(cinema._id)) || [];

    for (const room of rooms) {
      roomCandidates.push({
        cinema,
        rooms: [room],
      });
    }
  }

  const slots = shuffleWithSeed(START_SLOTS, `${movie._id}-${dateKey}-slots`);

  return slots.flatMap((slot) =>
    shuffleWithSeed(roomCandidates, `${movie._id}-${dateKey}-${slot}`).map(
      (candidate) => ({
        ...candidate,
        slot,
      }),
    ),
  );
}

export async function generateShowtimes({
  movieId,
  days = DEFAULT_SHOWTIME_DAYS,
  durationMinutes,
  metadata = {},
  targetDates = null,
} = {}) {
  const dateKeys =
    Array.isArray(targetDates) && targetDates.length > 0
      ? targetDates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d || "")))
      : getUpcomingDateKeys(days);
  const { cinemas, roomsByCinema } = await ensureCinemaRooms();

  let movies;
  if (movieId) {
    const movie = await ensureMovieForShowtimes(movieId, {
      ...metadata,
      durationMinutes,
    });
    movies = movie ? [movie] : [];
  } else {
    movies = await ensureDemoMovies();
  }

  if (movies.length === 0 || dateKeys.length === 0) {
    return {
      created: 0,
      skipped: 0,
      days: dateKeys.length,
      movies,
      cinemas,
    };
  }

  const existingAll = await Showtime.find({
    date: { $in: dateKeys },
  })
    .select("movieId roomId date startTime endTime status")
    .lean();

  const roomIntervalsByRoomId = new Map();
  const roomStartKeySet = new Set();
  const movieDateSlotsMap = new Map();

  for (const st of existingAll) {
    const roomIdStr = String(st.roomId);
    const startMs = new Date(st.startTime).getTime();
    const endMs = new Date(st.endTime).getTime();

    roomStartKeySet.add(`${roomIdStr}:${startMs}`);

    if (st.status !== "CANCELLED") {
      if (!roomIntervalsByRoomId.has(roomIdStr)) {
        roomIntervalsByRoomId.set(roomIdStr, []);
      }
      roomIntervalsByRoomId.get(roomIdStr).push({ startMs, endMs });
    }

    if (st.status !== "CANCELLED" && st.status !== "INACTIVE") {
      const movieDateKey = `${String(st.movieId)}:${st.date}`;
      if (!movieDateSlotsMap.has(movieDateKey)) {
        movieDateSlotsMap.set(movieDateKey, new Set());
      }
      movieDateSlotsMap
        .get(movieDateKey)
        .add(formatTimeLabel(new Date(st.startTime)));
    }
  }

  const docsToInsert = [];
  let skipped = 0;

  for (const dateKey of dateKeys) {
    for (let movieIndex = 0; movieIndex < movies.length; movieIndex++) {
      const movie = movies[movieIndex];
      const movieIdStr = String(movie._id);
      const movieDuration = getMovieDuration(movie, durationMinutes);
      const movieDateKey = `${movieIdStr}:${dateKey}`;
      const usedSlots = new Set(movieDateSlotsMap.get(movieDateKey) || []);
      let createdForMovieDate = Math.min(
        usedSlots.size,
        MAX_SHOWTIMES_PER_MOVIE_DATE,
      );

      if (createdForMovieDate >= TARGET_SHOWTIMES_PER_MOVIE_DATE) {
        skipped += 1;
        continue;
      }

      const candidates = buildShowtimeCandidates({
        cinemas,
        roomsByCinema,
        dateKey,
        movie,
      });

      for (const candidate of candidates) {
        if (createdForMovieDate >= TARGET_SHOWTIMES_PER_MOVIE_DATE) break;
        if (usedSlots.has(candidate.slot)) continue;

        const startTime = buildDateAtSlot(dateKey, candidate.slot);
        const startMs = startTime.getTime();
        const endTime = addMinutes(startTime, movieDuration);
        const endMs = endTime.getTime();

        let scheduled = false;
        for (const room of candidate.rooms) {
          const roomIdStr = String(room._id);
          if (roomStartKeySet.has(`${roomIdStr}:${startMs}`)) continue;
          const intervals = roomIntervalsByRoomId.get(roomIdStr) || [];
          if (hasBufferedIntervalOverlap(intervals, startMs, endMs)) continue;

          recordScheduledShowtime({
            movieIdStr,
            cinemaId: candidate.cinema._id,
            roomId: room._id,
            dateKey,
            slot: candidate.slot,
            startTime,
            endTime,
            durationMinutes: movieDuration,
            roomIntervalsByRoomId,
            roomStartKeySet,
            movieDateSlotsMap,
            docsToInsert,
          });
          createdForMovieDate += 1;
          usedSlots.add(candidate.slot);
          scheduled = true;
          break;
        }

        if (!scheduled) skipped += 1;
      }

      // Pass 2: guarantee every movie has at least MIN_DEMO_SHOWTIMES_PER_DATE demo showtimes
      // per day even when strict 140-minute room windows across existing movies are already full.
      while (createdForMovieDate < MIN_DEMO_SHOWTIMES_PER_DATE) {
        const fallback = scheduleDemoFallbackSlotInMemory({
          movie,
          dateKey,
          cinemas,
          roomsByCinema,
          usedSlots,
          roomIntervalsByRoomId,
          roomStartKeySet,
          movieDateSlotsMap,
          durationMinutes: movieDuration,
          docsToInsert,
        });
        if (!fallback.created) break;
        createdForMovieDate += 1;
        usedSlots.add(fallback.slot);
      }
    }
  }

  let created = 0;
  if (docsToInsert.length > 0) {
    try {
      const inserted = await Showtime.insertMany(docsToInsert, {
        ordered: false,
      });
      created = Array.isArray(inserted) ? inserted.length : docsToInsert.length;
    } catch (error) {
      const writeErrors = Array.isArray(error?.writeErrors)
        ? error.writeErrors
        : [];
      const allDuplicateKeys =
        error?.code === 11000 ||
        (writeErrors.length > 0 &&
          writeErrors.every((err) => err?.code === 11000));
      if (!allDuplicateKeys) {
        throw error;
      }
      if (typeof error?.result?.insertedCount === "number") {
        created = error.result.insertedCount;
      } else if (Array.isArray(error?.insertedDocs)) {
        created = error.insertedDocs.length;
      } else {
        created = Math.max(0, docsToInsert.length - writeErrors.length);
      }
    }
  }

  return {
    created,
    skipped,
    days: dateKeys.length,
    movies,
    cinemas,
  };
}

export async function ensureUpcomingShowtimesForMovie(
  movieId,
  { days = DEFAULT_SHOWTIME_DAYS, date = null, metadata = {} } = {},
) {
  if (!movieId) return { movie: null, missingDateKeys: [] };

  const dedupeKey = `${movieId}:${date || "upcoming"}`;
  if (inFlightGenerations.has(dedupeKey)) {
    return inFlightGenerations.get(dedupeKey);
  }

  const work = (async () => {
    const movie = await ensureMovieForShowtimes(movieId, metadata);
    if (!movie) return { movie: null, missingDateKeys: [] };

    const requiredDates =
      date && /^\d{4}-\d{2}-\d{2}$/.test(date)
        ? [date]
        : getUpcomingDateKeys(days);

    const existingDates = await Showtime.distinct("date", {
      movieId: movie._id,
      date: { $in: requiredDates },
      status: { $in: ["ACTIVE", "OPEN", "SCHEDULED"] },
    });
    const existingSet = new Set(existingDates);
    const missingDateKeys = requiredDates.filter((d) => !existingSet.has(d));

    if (missingDateKeys.length > 0) {
      await generateShowtimes({
        movieId: movie._id,
        targetDates: missingDateKeys,
        metadata,
      });
    }

    return { movie, missingDateKeys };
  })();

  inFlightGenerations.set(dedupeKey, work);
  try {
    return await work;
  } finally {
    inFlightGenerations.delete(dedupeKey);
  }
}

export function normalizeShowtimeStatus(status) {
  if (status === "SOLD_OUT") return "SOLD_OUT";
  if (status === "INACTIVE" || status === "CLOSED" || status === "CANCELLED")
    return "INACTIVE";
  return "ACTIVE";
}

function toId(value) {
  if (!value) return "";
  if (value._id) return String(value._id);
  return String(value);
}

export function serializeShowtime(showtime, soldSeats = []) {
  const room = showtime.roomId;
  const cinema = showtime.cinemaId || room?.cinemaId;
  const movie = showtime.movieId;
  const seatTemplate = room?.seatTemplateId;
  const roomLayout = getRoomLayoutForShowtime(showtime);
  const serializedRoomLayout = serializeRoomLayoutForShowtime(
    roomLayout,
    showtime,
  );
  const startTime = new Date(showtime.startTime);
  const endTime = new Date(showtime.endTime);
  const price = showtime.price ?? showtime.basePrice ?? DEFAULT_BASE_PRICE;

  return {
    id: String(showtime._id),
    movieId: toId(movie),
    tmdbId: movie?.tmdbId || null,
    cinemaId: toId(cinema),
    roomId: toId(room),
    screenId: serializedRoomLayout?.screenId || "",
    roomName: serializedRoomLayout?.roomName || room?.name || "",
    screenName: room?.name || "",
    date: showtime.date || formatDateKey(startTime),
    startTime: startTime.toISOString(),
    endTime: endTime.toISOString(),
    startTimeLabel: formatTimeLabel(startTime),
    endTimeLabel: formatTimeLabel(endTime),
    durationMinutes: showtime.durationMinutes,
    price,
    basePrice: showtime.basePrice,
    status: normalizeShowtimeStatus(showtime.status),
    createdAt: showtime.createdAt,
    updatedAt: showtime.updatedAt,
    movie: movie
      ? {
          id: toId(movie),
          tmdbId: movie.tmdbId || null,
          title: movie.tmdbRaw?.title || "",
        }
      : null,
    cinema: cinema
      ? {
          id: toId(cinema),
          name: cinema.name || "",
          address: cinema.address || "",
        }
      : null,
    room: room
      ? {
          id: toId(room),
          name: room.name || "",
          screenId: serializedRoomLayout?.screenId || "",
        }
      : null,
    roomLayout: serializedRoomLayout,
    seatTemplate: seatTemplate
      ? {
          id: toId(seatTemplate),
          name: seatTemplate.name || "",
          seats: seatTemplate.seats || [],
        }
      : null,
    soldSeats,
  };
}
