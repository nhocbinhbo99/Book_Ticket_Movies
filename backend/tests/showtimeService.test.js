import test from "node:test";
import assert from "node:assert/strict";
import {
  formatDateKey,
  formatTimeLabel,
  getUpcomingDateKeys,
  normalizeShowtimeStatus,
  serializeShowtime,
} from "../src/services/showtimeService.js";

test("formatDateKey formats Vietnam UTC+7 date across UTC midnight boundary", () => {
  // 2026-12-30T16:59:59Z is 2026-12-30 23:59:59 +07:00
  assert.equal(formatDateKey(new Date("2026-12-30T16:59:59.000Z")), "2026-12-30");
  // 2026-12-30T17:00:00Z rolls over to 2026-12-31 00:00:00 +07:00
  assert.equal(formatDateKey(new Date("2026-12-30T17:00:00.000Z")), "2026-12-31");
});

test("formatTimeLabel formats HH:MM in Vietnam UTC+7", () => {
  assert.equal(formatTimeLabel(new Date("2026-12-30T02:00:00.000Z")), "09:00");
  assert.equal(formatTimeLabel(new Date("2026-12-30T13:30:00.000Z")), "20:30");
});

test("getUpcomingDateKeys returns consecutive YYYY-MM-DD keys across year rollover", () => {
  const keys = getUpcomingDateKeys(4, new Date("2026-12-30T12:00:00.000Z"));
  assert.deepEqual(keys, ["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"]);
  assert.equal(getUpcomingDateKeys(7, new Date("2026-12-30T12:00:00.000Z")).length, 7);
});

test("normalizeShowtimeStatus maps status codes consistently", () => {
  assert.equal(normalizeShowtimeStatus("SOLD_OUT"), "SOLD_OUT");
  assert.equal(normalizeShowtimeStatus("INACTIVE"), "INACTIVE");
  assert.equal(normalizeShowtimeStatus("CLOSED"), "INACTIVE");
  assert.equal(normalizeShowtimeStatus("CANCELLED"), "INACTIVE");
  assert.equal(normalizeShowtimeStatus("OPEN"), "ACTIVE");
  assert.equal(normalizeShowtimeStatus("SCHEDULED"), "ACTIVE");
  assert.equal(normalizeShowtimeStatus("ACTIVE"), "ACTIVE");
});

test("serializeShowtime shapes showtime metadata, room layout fallback, and sold seats", () => {
  const serialized = serializeShowtime(
    {
      _id: "677250000000000000000001",
      movieId: { _id: "677250000000000000000002", tmdbId: 969681, tmdbRaw: { title: "Spider-Man" } },
      cinemaId: { _id: "677250000000000000000003", name: "TicketFlix Cinema", address: "HCMC" },
      roomId: {
        _id: "677250000000000000000004",
        name: "Room 99",
        seatTemplateId: { _id: "677250000000000000000005", name: "T1", seats: ["A1", "A2"] },
      },
      date: "2026-12-31",
      startTime: new Date("2026-12-31T02:00:00.000Z"),
      endTime: new Date("2026-12-31T04:00:00.000Z"),
      durationMinutes: 120,
      basePrice: 90000,
      price: 95000,
      status: "OPEN",
    },
    ["A1"],
  );

  assert.equal(serialized.id, "677250000000000000000001");
  assert.equal(serialized.movieId, "677250000000000000000002");
  assert.equal(serialized.tmdbId, 969681);
  assert.equal(serialized.date, "2026-12-31");
  assert.equal(serialized.startTimeLabel, "09:00");
  assert.equal(serialized.endTimeLabel, "11:00");
  assert.equal(serialized.price, 95000);
  assert.equal(serialized.status, "ACTIVE");
  assert.deepEqual(serialized.soldSeats, ["A1"]);
  assert.equal(serialized.movie.title, "Spider-Man");
  assert.equal(serialized.cinema.name, "TicketFlix Cinema");
});
