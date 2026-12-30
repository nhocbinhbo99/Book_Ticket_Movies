import { createContext, useCallback, useContext, useEffect, useState } from "react";
import en from "../i18n/en";
import vi from "../i18n/vi";

const LanguageContext = createContext(null);
const LANGUAGE_STORAGE_KEY = "tf_language";
const DICTIONARIES = { vi, en };

function readInitialLanguage() {
  if (typeof window === "undefined") return "vi";

  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return saved === "en" || saved === "vi" ? saved : "vi";
  } catch {
    return "vi";
  }
}

function getNestedValue(obj, dottedKey) {
  if (!obj || !dottedKey) return undefined;
  return String(dottedKey)
    .split(".")
    .reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

function interpolate(text, vars) {
  if (typeof text !== "string" || !vars) return text;
  return text.replace(/\{\{(\w+)\}\}/g, (_, name) =>
    vars[name] !== undefined && vars[name] !== null ? String(vars[name]) : "",
  );
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(readInitialLanguage);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = lang;
      document.title =
        lang === "en"
          ? "TicketFlix - Online Movie Ticket Booking"
          : "TicketFlix - Đặt vé xem phim trực tuyến";
    }
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors in private browsing mode
    }
  }, [lang]);

  const setLang = useCallback((nextLang) => {
    setLangState(nextLang === "en" ? "en" : "vi");
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === "vi" ? "en" : "vi"));
  }, []);

  const isEn = lang === "en";
  const locale = isEn ? "en-US" : "vi-VN";
  const tmdbLang = isEn ? "en-US" : "vi-VN";

  const t = useCallback(
    (key, vars) => {
      const activeDict = DICTIONARIES[lang] || vi;
      let val = getNestedValue(activeDict, key);
      if (val === undefined) {
        val = getNestedValue(vi, key);
      }
      if (val === undefined) return key;
      return typeof val === "string" ? interpolate(val, vars) : val;
    },
    [lang],
  );

  const formatCurrency = useCallback(
    (amount = 0) => {
      const numeric = Number(amount || 0);
      return isEn
        ? `${numeric.toLocaleString("en-US")} VND`
        : `${numeric.toLocaleString("vi-VN")}đ`;
    },
    [isEn],
  );

  const formatDate = useCallback(
    (value, options) => {
      if (!value) return t("common.updating");
      const dt = value instanceof Date ? value : new Date(value);
      if (Number.isNaN(dt.getTime())) return t("common.updating");
      return dt.toLocaleDateString(locale, options);
    },
    [locale, t],
  );

  const formatTime = useCallback(
    (value, options) => {
      if (!value) return "";
      const dt = value instanceof Date ? value : new Date(value);
      if (Number.isNaN(dt.getTime())) return "";
      return dt.toLocaleTimeString(locale, options);
    },
    [locale],
  );

  const formatDateTime = useCallback(
    (value, options) => {
      if (!value) return t("common.updating");
      const dt = value instanceof Date ? value : new Date(value);
      if (Number.isNaN(dt.getTime())) return t("common.updating");
      return dt.toLocaleString(locale, options);
    },
    [locale, t],
  );

  const translateSeatType = useCallback(
    (type) => {
      const normalized = String(type || "STANDARD").toUpperCase();
      return t(`seat.types.${normalized}`) !== `seat.types.${normalized}`
        ? t(`seat.types.${normalized}`)
        : normalized;
    },
    [t],
  );

  const translateStatus = useCallback(
    (status) => {
      const normalized = String(status || "").toUpperCase();
      const key = `tickets.statuses.${normalized}`;
      const mapped = t(key);
      return mapped !== key ? mapped : status || t("common.updating");
    },
    [t],
  );

  const translatePaymentMethod = useCallback(
    (method) => {
      const normalized = String(method || "vietqr").toLowerCase();
      const key = `payment.methods.${normalized}.name`;
      const mapped = t(key);
      return mapped !== key ? mapped : method || "VietQR";
    },
    [t],
  );

  const localizeError = useCallback(
    (rawMessage, fallbackKey = "common.errorGeneric") => {
      const msg = String(rawMessage || "").trim();
      if (!msg) return t(fallbackKey);

      const lower = msg.toLowerCase();
      if (lower.includes("đăng nhập") || lower.includes("unauthorized") || lower.includes("token")) {
        return t("errors.authRequired");
      }
      if (lower.includes("mật khẩu không đúng") || lower.includes("invalid credentials") || lower.includes("wrong password")) {
        return t("errors.invalidCredentials");
      }
      if (lower.includes("email đã tồn tại") || lower.includes("already exists") || lower.includes("already registered")) {
        return t("errors.emailExists");
      }
      if (lower.includes("otp")) {
        return t("errors.invalidOtp");
      }
      if (lower.includes("quá thời gian") || lower.includes("timed out")) {
        return t("errors.networkTimeout");
      }
      if (lower.includes("showtimes")) {
        return t("booking.showtimeError");
      }
      if (lower.includes("showtime seats")) {
        return t("booking.seatError");
      }
      return msg;
    },
    [t],
  );

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        isEn,
        locale,
        tmdbLang,
        t,
        formatCurrency,
        formatDate,
        formatTime,
        formatDateTime,
        translateSeatType,
        translateStatus,
        translatePaymentMethod,
        localizeError,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used inside <LanguageProvider>");
  return ctx;
}
