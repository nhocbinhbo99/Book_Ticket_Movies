import crypto from "crypto";
import axios from "axios";
import mongoose from "mongoose";
import QRCode from "qrcode";
import Booking from "../models/Booking.js";
import Showtime from "../models/Showtime.js";
import Ticket from "../models/Ticket.js";
import {
  getRoomLayoutForShowtime,
  getSeatCodesForLayout,
  getSeatPriceForCode,
  getSeatTypeForCode,
  getTicketSeatType,
  serializeRoomLayoutForShowtime,
} from "../services/roomLayoutService.js";
// sendBookingConfirmationEmail removed

const VIETQR_BANK_ID = process.env.VIETQR_BANK_ID || "MB";
const VIETQR_BANK_NAME = process.env.VIETQR_BANK_NAME || "MB Bank (Quân Đội)";
const VIETQR_ACCOUNT_NO = process.env.VIETQR_ACCOUNT_NO || "0901234567";
const VIETQR_ACCOUNT_NAME = process.env.VIETQR_ACCOUNT_NAME || "TICKETFLIX CINEMA";
const VIETQR_TEMPLATE = process.env.VIETQR_TEMPLATE || "compact2";
const HOLD_DURATION_MS = 10 * 60 * 1000;

const PARTNER_CODE = process.env.MOMO_PARTNER_CODE || "MOMO";
const ACCESS_KEY = process.env.MOMO_ACCESS_KEY || "F8BBA842ECF85";
const SECRET_KEY = process.env.MOMO_SECRET_KEY || "K951B6PE1waDMi640xX08PD3vg6EkVlz";
const ENDPOINT =
  process.env.MOMO_ENDPOINT || "https://test-payment.momo.vn/v2/gateway/api/create";
const IPN_URL =
  process.env.MOMO_IPN_URL || "http://localhost:5001/api/payment/momo-callback";
const REDIRECT_URL =
  process.env.MOMO_REDIRECT_URL || "http://localhost:5173/payment-result";

function buildRawSignature(params) {
  const { accessKey, amount, extraData, ipnUrl, orderId, orderInfo, partnerCode, redirectUrl, requestId, requestType } = params;
  return [
    `accessKey=${accessKey}`,
    `amount=${amount}`,
    `extraData=${extraData}`,
    `ipnUrl=${ipnUrl}`,
    `orderId=${orderId}`,
    `orderInfo=${orderInfo}`,
    `partnerCode=${partnerCode}`,
    `redirectUrl=${redirectUrl}`,
    `requestId=${requestId}`,
    `requestType=${requestType}`,
  ].join("&");
}

const SEAT_TYPE_MAP = { VIP: "VIP", couple: "COUPLE" };

function normalizeSeatType(seatType) {
  return SEAT_TYPE_MAP[seatType] || "NORMAL";
}

function createHmacSignature(rawSignature) {
  return crypto.createHmac("sha256", SECRET_KEY).update(rawSignature).digest("hex");
}

/** Generate a unique orderId with a random suffix to avoid collisions */
function generateOrderId() {
  const randomPart = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `${PARTNER_CODE}${Date.now()}${randomPart}`;
}

/** Sanitize orderId: only allow alphanumeric chars matching MoMo orderId format */
function sanitizeString(value, maxLength = 100) {
  return String(value || "").replace(/[^A-Za-z0-9]/g, "").slice(0, maxLength);
}

export const createMomoOrder = async (req, res) => {
  try {
    const {
      showtimeId,
      movieTitle,
      cinemaId,
      cinemaName,
      screenId,
      roomName,
      selectedSeats = [],
      seats = [],
      totalPrice,
      paymentMethod,
      customerName,
      email,
      phone,
    } = req.body || {};

    if (!totalPrice || totalPrice <= 0) {
      return res.status(400).json({ message: "Invalid amount." });
    }

    const orderId = generateOrderId();
    const requestId = orderId;
    const amount = String(totalPrice);
    const orderInfo = `Đặt vé: ${movieTitle || "Movie"} - ${selectedSeats.join(", ")}`;
    const requestType = "payWithMethod";
    const extraData = Buffer.from(
      JSON.stringify({ showtimeId, seats, paymentMethod, customerName, email, phone }),
    ).toString("base64");

    const redirectUrl = `${REDIRECT_URL}?orderId=${orderId}`;
    const ipnUrl = IPN_URL;

    const rawSignature = buildRawSignature({
      accessKey: ACCESS_KEY,
      amount,
      extraData,
      ipnUrl,
      orderId,
      orderInfo,
      partnerCode: PARTNER_CODE,
      redirectUrl,
      requestId,
      requestType,
    });

    const signature = createHmacSignature(rawSignature);

    const requestBody = {
      partnerCode: PARTNER_CODE,
      partnerName: "BookingFlix",
      storeId: "BookingFlixStore",
      requestId,
      amount,
      orderId,
      orderInfo,
      redirectUrl,
      ipnUrl,
      lang: "vi",
      requestType,
      autoCapture: true,
      extraData,
      signature,
    };

    const momoResponse = await axios.post(ENDPOINT, requestBody, {
      headers: { "Content-Type": "application/json" },
    });

    const { resultCode, payUrl, message } = momoResponse.data;

    if (Number(resultCode) !== 0) {
      return res.status(400).json({
        message: `MoMo error: ${message}`,
        resultCode,
      });
    }

    // Create a PENDING booking so we can update it on callback
    const booking = await Booking.create({
      showtimeId,
      userId: req.user?._id || null,
      movieTitle: movieTitle || "",
      cinemaId: cinemaId || "",
      cinemaName: cinemaName || "",
      screenId: screenId || "",
      roomName: roomName || "",
      selectedSeats,
      seats,
      paymentMethod: paymentMethod || "momo",
      customerName: customerName || req.user?.fullName || "TicketFlix Guest",
      email: email || req.user?.email || "",
      phone: phone || req.user?.phone || "",
      status: "PENDING",
      totalAmount: Number(totalPrice),
      momoOrderId: orderId,
    });

    booking.orderCode = `TF${String(booking._id).slice(-8).toUpperCase()}`;
    await booking.save();

    return res.json({
      success: true,
      payUrl,
      orderId,
      bookingId: String(booking._id),
    });
  } catch (err) {
    console.error("createMomoOrder error:", err?.response?.data || err.message || err);
    return res.status(500).json({
      message: "Cannot create MoMo order. Please try again.",
      detail: err?.response?.data || err.message,
    });
  }
};

export const momoCallback = async (req, res) => {
  try {
    const { orderId, resultCode, transId, message, signature: momoSignature } = req.body || {};

    console.log("MoMo IPN callback:", { orderId, resultCode, transId, message });

    // Verify MoMo IPN signature to prevent spoofed callbacks
    if (momoSignature) {
      const {
        accessKey,
        amount,
        extraData,
        message: msg,
        orderInfo,
        orderType,
        partnerCode,
        payType,
        requestId,
        responseTime,
        resultCode: rc,
      } = req.body;

      const rawSignatureCheck = [
        `accessKey=${ACCESS_KEY}`,
        `amount=${amount}`,
        `extraData=${extraData}`,
        `message=${msg}`,
        `orderId=${orderId}`,
        `orderInfo=${orderInfo}`,
        `orderType=${orderType}`,
        `partnerCode=${partnerCode}`,
        `payType=${payType}`,
        `requestId=${requestId}`,
        `responseTime=${responseTime}`,
        `resultCode=${rc}`,
        `transId=${transId}`,
      ].join("&");

      const expectedSignature = createHmacSignature(rawSignatureCheck);
      if (expectedSignature !== momoSignature) {
        console.warn("MoMo IPN signature mismatch for orderId:", orderId);
        return res.status(400).json({ success: false, message: "Invalid signature" });
      }
    }

    const safeOrderId = sanitizeString(orderId);
    const booking = await Booking.findOne({ momoOrderId: safeOrderId });

    if (!booking) {
      console.warn("Booking not found for MoMo orderId:", safeOrderId);
      return res.json({ success: false, message: "Booking not found" });
    }

    if (Number(resultCode) === 0) {
      // Payment successful
      booking.status = "PAID";
      booking.paymentStatus = "PAID";
      booking.transactionId = String(transId || "");
      await booking.save();

      // Create tickets
      const existingTickets = await Ticket.find({ bookingId: booking._id }).lean();
      if (existingTickets.length === 0) {
        await Ticket.insertMany(
          booking.seats.map((seat) => ({
            showtimeId: booking.showtimeId,
            bookingId: booking._id,
            seatCode: seat.seatCode,
            seatType: normalizeSeatType(seat.seatType),
            price: seat.price,
            status: "PAID",
          })),
          { ordered: false },
        );
      }

      // Email sending removed (previously sent booking confirmation here)
    } else {
      booking.status = "CANCELLED";
      booking.paymentStatus = "FAILED";
      await booking.save();
    }

    return res.json({ success: true });
  } catch (err) {
    console.error("momoCallback error:", err.message || err);
    return res.status(500).json({ message: "Callback processing error." });
  }
};

export const createVietQROrder = async (req, res) => {
  try {
    const currentUser = req.user || null;
    if (!currentUser?._id) {
      return res.status(401).json({ message: "Vui lòng đăng nhập để đặt vé." });
    }

    const {
      showtimeId,
      movieTitle,
      selectedSeats: rawSelectedSeats = [],
      seats: rawDetailedSeats = [],
      paymentMethod,
      customerName,
      email,
      phone,
    } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(showtimeId)) {
      return res.status(400).json({ message: "Suất chiếu không hợp lệ." });
    }

    const fromDetailed = Array.isArray(rawDetailedSeats)
      ? rawDetailedSeats.map((s) => s?.seatCode || s?.code || s)
      : [];
    const fromSelected = Array.isArray(rawSelectedSeats) ? rawSelectedSeats : [];
    const selectedSeats = Array.from(
      new Set(
        [...fromSelected, ...fromDetailed]
          .map((code) => String(code || "").trim().toUpperCase())
          .filter(Boolean),
      ),
    );

    if (selectedSeats.length === 0) {
      return res.status(400).json({ message: "Vui lòng chọn ít nhất một ghế." });
    }

    const showtime = await Showtime.findById(showtimeId)
      .populate({ path: "cinemaId", select: "name address" })
      .populate({
        path: "roomId",
        select: "name cinemaId seatTemplateId",
        populate: [
          { path: "cinemaId", select: "name address" },
          { path: "seatTemplateId", select: "name seats" },
        ],
      });

    if (!showtime) {
      return res.status(404).json({ message: "Không tìm thấy suất chiếu." });
    }

    const layout = getRoomLayoutForShowtime(showtime);
    if (!layout) {
      return res.status(400).json({ message: "Không tìm thấy sơ đồ phòng chiếu." });
    }

    const validSeatCodes = new Set(getSeatCodesForLayout(layout));
    const invalidSeats = selectedSeats.filter((code) => !validSeatCodes.has(code));
    if (invalidSeats.length > 0) {
      return res.status(400).json({ message: `Ghế không hợp lệ: ${invalidSeats.join(", ")}` });
    }

    const existingTickets = await Ticket.find({
      showtimeId: showtime._id,
      seatCode: { $in: selectedSeats },
      status: { $in: ["HELD", "PAID"] },
    })
      .select("seatCode")
      .lean();

    if (existingTickets.length > 0) {
      const soldSeats = existingTickets.map((t) => t.seatCode);
      return res.status(409).json({
        message: `Ghế đã được đặt: ${soldSeats.join(", ")}`,
        soldSeats,
      });
    }

    // Only block if held by another authenticated user (allow seamless takeover from stale/guest holds)
    const now = Date.now();
    if (req.heldSeatsMap) {
      const conflictSeats = [];
      for (const seatCode of selectedSeats) {
        const held = req.heldSeatsMap.get(`${String(showtime._id)}:${seatCode}`);
        const heldUserId = String(held?.userId || "");
        const isGuestHold = !heldUserId || heldUserId.startsWith("guest_");
        if (held && held.expiresAt > now && !isGuestHold && heldUserId !== String(currentUser._id)) {
          conflictSeats.push(seatCode);
        }
      }
      if (conflictSeats.length > 0) {
        return res.status(409).json({
          message: `Ghế đang được người khác giữ: ${conflictSeats.join(", ")}`,
          soldSeats: conflictSeats,
        });
      }
    }

    const roomData = serializeRoomLayoutForShowtime(layout, showtime);
    const fallbackBasePrice = Number(showtime.price ?? showtime.basePrice) || 70000;
    const authoritativeSeats = selectedSeats.map((seatCode) => {
      const seatType = getSeatTypeForCode(layout, seatCode);
      const layoutPrice = getSeatPriceForCode(layout, seatCode);
      const price = layoutPrice > 0 ? layoutPrice : fallbackBasePrice;
      return { seatCode, seatType, price };
    });
    const totalAmount = authoritativeSeats.reduce((sum, s) => sum + s.price, 0);

    const orderCode = `TF${Date.now().toString(36).toUpperCase()}${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
    const vietqrUrl = `https://img.vietqr.io/image/${VIETQR_BANK_ID}-${VIETQR_ACCOUNT_NO}-${VIETQR_TEMPLATE}.png?amount=${totalAmount}&addInfo=${encodeURIComponent(orderCode)}&accountName=${encodeURIComponent(VIETQR_ACCOUNT_NAME)}`;
    const expiresAt = new Date(Date.now() + HOLD_DURATION_MS);

    const booking = await Booking.create({
      showtimeId: showtime._id,
      userId: currentUser._id,
      orderCode,
      movieTitle: String(movieTitle || showtime.movieId?.tmdbRaw?.title || "").trim(),
      cinemaId: roomData.cinemaId || String(showtime.cinemaId?._id || showtime.cinemaId || ""),
      cinemaName: roomData.cinemaName || showtime.cinemaId?.name || "",
      screenId: roomData.screenId || String(showtime.roomId?._id || showtime.roomId || ""),
      roomName: roomData.roomName || showtime.roomId?.name || "",
      selectedSeats,
      seats: authoritativeSeats,
      paymentMethod: paymentMethod || "vietqr",
      customerName: String(customerName || currentUser.fullName || currentUser.email || "Khách hàng").trim(),
      email: String(email || currentUser.email || "").trim(),
      phone: String(phone || currentUser.phone || "").trim(),
      status: "PENDING",
      paymentStatus: "PENDING",
      totalAmount,
      vietqrUrl,
      expiresAt,
    });

    // Claim socket holds under the authenticated user for the 10-minute payment window
    if (req.heldSeatsMap) {
      const showtimeIdStr = String(showtime._id);
      const authUserId = String(currentUser._id);
      const holdExp = expiresAt.getTime();

      for (const seatCode of selectedSeats) {
        const key = `${showtimeIdStr}:${seatCode}`;
        const prevHold = req.heldSeatsMap.get(key);
        if (prevHold) {
          clearTimeout(prevHold.timer);
          if (prevHold.userId && req.userHeldSeats?.has(prevHold.userId)) {
            req.userHeldSeats.get(prevHold.userId).delete(key);
          }
        }
        const timer = setTimeout(() => {
          req.heldSeatsMap.delete(key);
          if (req.userHeldSeats?.has(authUserId)) {
            req.userHeldSeats.get(authUserId).delete(key);
          }
          req.io?.to(showtimeIdStr).emit("seat:released", { seatCode, showtimeId: showtimeIdStr });
        }, HOLD_DURATION_MS);

        req.heldSeatsMap.set(key, { userId: authUserId, timer, expiresAt: holdExp });
        if (req.userHeldSeats) {
          if (!req.userHeldSeats.has(authUserId)) {
            req.userHeldSeats.set(authUserId, new Set());
          }
          req.userHeldSeats.get(authUserId).add(key);
        }
        req.io?.to(showtimeIdStr).emit("seat:held", {
          seatCode,
          userId: authUserId,
          expiresAt: holdExp,
          showtimeId: showtimeIdStr,
        });
      }
    }

    return res.status(201).json({
      success: true,
      bookingId: String(booking._id),
      orderCode,
      vietqrUrl,
      expiresAt,
      totalAmount,
      seats: authoritativeSeats,
      bankInfo: {
        bankId: VIETQR_BANK_ID,
        bankName: VIETQR_BANK_NAME,
        accountNo: VIETQR_ACCOUNT_NO,
        accountName: VIETQR_ACCOUNT_NAME,
      },
    });
  } catch (err) {
    console.error("createVietQROrder error:", err.message || err);
    return res.status(500).json({ message: "Không thể khởi tạo đơn thanh toán VietQR. Vui lòng thử lại." });
  }
};

export const confirmVietQROrder = async (req, res) => {
  try {
    const currentUser = req.user || null;
    if (!currentUser?._id) {
      return res.status(401).json({ message: "Vui lòng đăng nhập để xác nhận thanh toán." });
    }

    const orderCode = sanitizeString(req.params.orderCode, 40);
    if (!orderCode) {
      return res.status(400).json({ message: "Mã đơn hàng không hợp lệ." });
    }

    const booking = await Booking.findOne({ orderCode });
    if (!booking) {
      return res.status(404).json({ message: "Không tìm thấy đơn đặt vé." });
    }

    if (booking.userId && String(booking.userId) !== String(currentUser._id)) {
      return res.status(403).json({ message: "Bạn không có quyền xác nhận đơn hàng này." });
    }

    // Idempotent: already paid
    if (booking.status === "PAID" && booking.paymentStatus === "PAID") {
      return res.status(200).json({
        success: true,
        orderCode: booking.orderCode,
        bookingId: String(booking._id),
        status: booking.status,
        paymentStatus: booking.paymentStatus,
        transactionId: booking.transactionId,
        totalAmount: booking.totalAmount,
        movieTitle: booking.movieTitle,
        cinemaName: booking.cinemaName,
        roomName: booking.roomName,
        selectedSeats: booking.selectedSeats,
        seats: booking.seats,
        ticketQrDataUrl: booking.ticketQrDataUrl,
        paidAt: booking.paidAt,
      });
    }

    if (booking.expiresAt && new Date(booking.expiresAt).getTime() < Date.now()) {
      booking.status = "CANCELLED";
      booking.paymentStatus = "FAILED";
      await booking.save();
      return res.status(410).json({ message: "Phiên giữ ghế (10 phút) đã hết hạn. Vui lòng chọn lại ghế." });
    }

    // Re-check seat availability before issuing tickets
    const conflictingTickets = await Ticket.find({
      showtimeId: booking.showtimeId,
      seatCode: { $in: booking.selectedSeats },
      status: { $in: ["HELD", "PAID"] },
    })
      .select("seatCode")
      .lean();

    if (conflictingTickets.length > 0) {
      booking.status = "CANCELLED";
      booking.paymentStatus = "FAILED";
      await booking.save();
      const soldSeats = conflictingTickets.map((t) => t.seatCode);
      return res.status(409).json({
        message: `Rất tiếc, ghế ${soldSeats.join(", ")} vừa được người khác đặt.`,
        soldSeats,
      });
    }

    const showtimeIdStr = String(booking.showtimeId);
    const ticketPayload = JSON.stringify({
      orderCode: booking.orderCode,
      showtimeId: showtimeIdStr,
      movie: booking.movieTitle,
      cinema: booking.cinemaName,
      room: booking.roomName,
      seats: booking.selectedSeats,
      amount: booking.totalAmount,
      verified: true,
    });
    const ticketQrDataUrl = await QRCode.toDataURL(ticketPayload, {
      width: 300,
      margin: 2,
      color: { dark: "#0D1017", light: "#FFFFFF" },
    });

    const existingTickets = await Ticket.find({ bookingId: booking._id }).lean();
    if (existingTickets.length === 0) {
      await Ticket.insertMany(
        booking.seats.map((seat) => ({
          showtimeId: booking.showtimeId,
          bookingId: booking._id,
          userId: booking.userId,
          seatCode: seat.seatCode,
          seatType: getTicketSeatType(seat.seatType),
          price: seat.price,
          status: "PAID",
        })),
        { ordered: false },
      );
    }

    booking.status = "PAID";
    booking.paymentStatus = "PAID";
    booking.transactionId = `VQR-${booking.orderCode}`;
    booking.paidAt = new Date();
    booking.ticketQrDataUrl = ticketQrDataUrl;
    await booking.save();

    // Clear held seats in Socket map and notify room
    if (req.heldSeatsMap) {
      for (const seatCode of booking.selectedSeats) {
        const key = `${showtimeIdStr}:${seatCode}`;
        const held = req.heldSeatsMap.get(key);
        if (held) {
          clearTimeout(held.timer);
          req.heldSeatsMap.delete(key);
          if (held.userId && req.userHeldSeats?.has(held.userId)) {
            req.userHeldSeats.get(held.userId).delete(key);
          }
        }
        if (req.userHeldSeats && booking.userId && req.userHeldSeats.has(String(booking.userId))) {
          req.userHeldSeats.get(String(booking.userId)).delete(key);
        }
      }
    }
    if (req.io) {
      req.io.to(showtimeIdStr).emit("seat:sold", {
        seats: booking.selectedSeats,
        showtimeId: showtimeIdStr,
      });
    }

    return res.status(200).json({
      success: true,
      orderCode: booking.orderCode,
      bookingId: String(booking._id),
      status: booking.status,
      paymentStatus: booking.paymentStatus,
      transactionId: booking.transactionId,
      totalAmount: booking.totalAmount,
      movieTitle: booking.movieTitle,
      cinemaName: booking.cinemaName,
      roomName: booking.roomName,
      selectedSeats: booking.selectedSeats,
      seats: booking.seats,
      ticketQrDataUrl,
      paidAt: booking.paidAt,
    });
  } catch (err) {
    console.error("confirmVietQROrder error:", err.message || err);
    return res.status(500).json({ message: "Không thể xác nhận thanh toán. Vui lòng thử lại." });
  }
};

export const checkPaymentStatus = async (req, res) => {
  try {
    const safeOrderId = sanitizeString(req.params.orderId);

    if (!safeOrderId) {
      return res.status(400).json({ message: "Invalid order id." });
    }

    const booking = await Booking.findOne({
      $or: [{ orderCode: safeOrderId }, { momoOrderId: safeOrderId }],
    }).lean();

    if (!booking) {
      return res.status(404).json({ message: "Order not found." });
    }

    return res.json({
      orderId: safeOrderId,
      bookingId: String(booking._id),
      orderCode: booking.orderCode,
      status: booking.status,
      paymentStatus: booking.paymentStatus,
      transactionId: booking.transactionId,
      totalAmount: booking.totalAmount,
      movieTitle: booking.movieTitle,
      cinemaName: booking.cinemaName,
      roomName: booking.roomName,
      selectedSeats: booking.selectedSeats,
      seats: booking.seats,
      ticketQrDataUrl: booking.ticketQrDataUrl || "",
      paidAt: booking.paidAt || null,
    });
  } catch (err) {
    console.error("checkPaymentStatus error:", err.message || err);
    return res.status(500).json({ message: "Cannot check payment status." });
  }
};

// POST /api/payment/_test-email
export const sendTestEmail = async (req, res) => {
  try {
    const { to, subject, text } = req.body || {};
    if (!to) {
      return res.status(400).json({ message: "Missing 'to' in body." });
    }

    await sendTestEmailUtil({ to, subject, text });
    return res.json({ success: true, to });
  } catch (err) {
    console.error("sendTestEmail error:", err && err.message ? err.message : err);
    return res.status(500).json({ message: "Cannot send test email.", detail: err?.message || err });
  }
};

