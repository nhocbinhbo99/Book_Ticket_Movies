import { useState, useRef, useEffect } from "react";
import { motion as Motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Calendar,
  Camera,
  Film,
  Heart,
  Home,
  KeyRound,
  LogOut,
  Mail,
  Pencil,
  Phone,
  Ticket,
  User,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { updateProfileApi } from "../services/auth";
import { getMyBookings } from "../services/bookings";
import { getFavorites } from "../services/favorites";

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: (i) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, delay: i * 0.05, ease: "easeOut" },
  }),
};

function AvatarCircle({ user, size = 96, onClick, uploading, title }) {
  const initials = user?.fullName
    ? user.fullName
        .split(" ")
        .map((w) => w[0])
        .slice(-2)
        .join("")
        .toUpperCase()
    : "U";

  return (
    <button
      type="button"
      className="group relative shrink-0 cursor-pointer rounded-full focus:outline-none"
      onClick={onClick}
      title={title}
      style={{ width: size, height: size }}
    >
      {user?.avatar ? (
        <img
          src={user.avatar}
          alt={user.fullName}
          className="h-full w-full rounded-full object-cover ring-2 ring-[#F6C453]/60"
        />
      ) : (
        <div
          className="flex h-full w-full items-center justify-center rounded-full bg-[#0D1017] font-bold text-[#F6C453] ring-2 ring-[#F6C453]/60"
          style={{ fontSize: size * 0.34 }}
        >
          {initials}
        </div>
      )}

      <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/60 opacity-0 transition-opacity group-hover:opacity-100">
        {uploading ? (
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#F6C453] border-t-transparent" />
        ) : (
          <Camera className="h-5 w-5 text-white" />
        )}
      </div>
    </button>
  );
}

function StatCard(props) {
  const { label, value, i } = props;
  const Icon = props.Icon;
  return (
    <Motion.div
      variants={fadeUp}
      custom={i}
      initial="hidden"
      animate="show"
      className="flex items-center gap-4 rounded-2xl border border-[#2B3444] bg-[#171D29] p-5"
    >
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-[#F6C453] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
        <Icon className="h-6 w-6" />
      </div>
      <div>
        <p className="text-2xl font-bold text-white">{value}</p>
        <p className="text-xs text-white/60">{label}</p>
      </div>
    </Motion.div>
  );
}

function InfoRow(props) {
  const {
    label,
    value,
    editing,
    onChange,
    placeholder,
    readOnly,
    lockedLabel,
  } = props;
  const Icon = props.Icon;
  return (
    <div className="flex items-center gap-4 rounded-xl border border-[#2B3444] bg-[#0D1017]/60 px-4 py-3.5 transition-colors hover:border-[#F6C453]/30">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/5 text-[#F6C453]">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="mb-0.5 text-xs text-white/50">{label}</p>
        {editing && !readOnly ? (
          <input
            type="text"
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full border-b border-[#F6C453]/60 bg-transparent py-0.5 text-sm text-white placeholder-gray-500 focus:border-[#F6C453] focus:outline-none"
          />
        ) : (
          <p
            className={`truncate text-sm font-medium ${
              value ? "text-white" : "italic text-gray-500"
            }`}
          >
            {value || placeholder}
          </p>
        )}
      </div>
      {readOnly && (
        <span className="shrink-0 rounded-full border border-[#2B3444] bg-white/5 px-2.5 py-0.5 text-[11px] text-white/50">
          {lockedLabel}
        </span>
      )}
    </div>
  );
}

export default function ProfilePage() {
  const { user, token, logout, updateUser } = useAuth();
  const { t, formatDate, localizeError } = useLanguage();
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const [editing, setEditing] = useState(false);
  const [editFullName, setEditFullName] = useState(user?.fullName || "");
  const [editPhone, setEditPhone] = useState(user?.phone || "");

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [saveErr, setSaveErr] = useState("");

  const [bookingsCount, setBookingsCount] = useState(0);
  const [favoritesCount, setFavoritesCount] = useState(0);
  const [showLogout, setShowLogout] = useState(false);

  useEffect(() => {
    if (token) {
      getMyBookings(token)
        .then((data) => {
          if (Array.isArray(data)) {
            setBookingsCount(data.length);
          } else if (Array.isArray(data?.bookings)) {
            setBookingsCount(data.bookings.length);
          }
        })
        .catch((err) =>
          console.error("Failed to fetch bookings for profile:", err),
        );

      getFavorites(token)
        .then((data) => {
          if (data?.favorites) {
            setFavoritesCount(data.favorites.length);
          }
        })
        .catch((err) => console.error("Failed to fetch favorites:", err));
    }
  }, [token]);

  const joinedDate = user?.createdAt
    ? formatDate(user.createdAt, { year: "numeric", month: "long" })
    : t("profile.newMember");

  const handleAvatarClick = () => fileRef.current?.click();

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setSaveErr(t("profile.errImageType"));
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setSaveErr(t("profile.errImageSize"));
      return;
    }

    setUploading(true);
    setSaveErr("");
    try {
      const base64 = await resizeImage(file, 256);
      const result = await updateProfileApi(token, { avatar: base64 });
      updateUser(result.user);
      setSaveMsg(t("profile.avatarUpdated"));
      setTimeout(() => setSaveMsg(""), 3000);
    } catch (err) {
      setSaveErr(localizeError(err.message, "profile.errUploadFailed"));
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveErr("");
    try {
      const result = await updateProfileApi(token, {
        fullName: editFullName,
        phone: editPhone,
      });
      updateUser(result.user);
      setSaveMsg(t("profile.profileSaved"));
      setEditing(false);
      setTimeout(() => setSaveMsg(""), 3000);
    } catch (err) {
      setSaveErr(localizeError(err.message, "profile.errSaveFailed"));
    } finally {
      setSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setEditFullName(user?.fullName || "");
    setEditPhone(user?.phone || "");
    setEditing(false);
    setSaveErr("");
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen px-4 pb-16 pt-24 text-white sm:px-6">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      <div className="mx-auto max-w-4xl space-y-6">
        <AnimatePresence>
          {(saveMsg || saveErr) && (
            <Motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className={`fixed left-1/2 top-20 z-50 -translate-x-1/2 rounded-xl border px-5 py-3 text-sm font-medium shadow-2xl ${
                saveMsg
                  ? "border-emerald-500/40 bg-[#171D29] text-emerald-300"
                  : "border-red-500/40 bg-[#171D29] text-red-300"
              }`}
            >
              {saveMsg || saveErr}
            </Motion.div>
          )}
        </AnimatePresence>

        {/* Hero card */}
        <Motion.div
          variants={fadeUp}
          custom={0}
          initial="hidden"
          animate="show"
          className="rounded-3xl border border-[#2B3444] bg-[#171D29] p-6 sm:p-8"
        >
          <div className="flex flex-col items-center gap-6 md:flex-row">
            <AvatarCircle
              user={user}
              size={96}
              onClick={handleAvatarClick}
              uploading={uploading}
              title={t("profile.changeAvatarTitle")}
            />

            <div className="flex-1 text-center md:text-left">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#F6C453]">
                {t("profile.kicker")}
              </p>
              <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
                {user?.fullName || t("profile.defaultName")}
              </h1>
              <p className="mt-1 text-sm text-white/65">{user?.email}</p>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2 md:justify-start">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2B3444] bg-[#0D1017]/60 px-3 py-1 text-xs text-white/80">
                  <Calendar className="h-3.5 w-3.5 text-[#F6C453]" />
                  <span>
                    {t("profile.joinedPrefix")} {joinedDate}
                  </span>
                </span>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => navigate("/ticket")}
                className="inline-flex items-center gap-2 rounded-xl bg-[#F6C453] px-4 py-2.5 text-sm font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e]"
              >
                <Ticket className="h-4 w-4" />
                <span>{t("profile.myTicketsBtn")}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowLogout(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm font-semibold text-red-300 transition hover:bg-red-500/20"
              >
                <LogOut className="h-4 w-4" />
                <span>{t("profile.logoutBtn")}</span>
              </button>
            </div>
          </div>
        </Motion.div>

        {/* Stats */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatCard
            Icon={Ticket}
            label={t("profile.statBookedTickets")}
            value={bookingsCount.toString()}
            i={1}
          />
          <StatCard
            Icon={Heart}
            label={t("profile.statFavorites")}
            value={favoritesCount.toString()}
            i={2}
          />
        </div>

        {/* Account Info */}
        <Motion.div
          variants={fadeUp}
          custom={3}
          initial="hidden"
          animate="show"
          className="rounded-3xl border border-[#2B3444] bg-[#171D29] p-6 sm:p-8"
        >
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-white">
              {t("profile.accountInfoTitle")}
            </h2>

            {!editing ? (
              <button
                type="button"
                onClick={() => {
                  setEditing(true);
                  setSaveMsg("");
                  setSaveErr("");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#2B3444] bg-white/5 px-3.5 py-2 text-xs font-semibold text-white transition hover:border-[#F6C453] hover:text-[#F6C453]"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>{t("common.edit")}</span>
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="rounded-xl border border-[#2B3444] px-3.5 py-2 text-xs font-medium text-white/70 transition hover:bg-white/5"
                >
                  {t("common.cancel")}
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#F6C453] px-4 py-2 text-xs font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e] disabled:opacity-60"
                >
                  {saving && (
                    <span className="h-3 w-3 animate-spin rounded-full border-2 border-[#0D1017] border-t-transparent" />
                  )}
                  <span>{t("common.saveChanges")}</span>
                </button>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <InfoRow
              Icon={User}
              label={t("profile.fullNameLabel")}
              value={editing ? editFullName : user?.fullName}
              editing={editing}
              onChange={setEditFullName}
              placeholder={t("common.updating")}
              lockedLabel={t("common.fixedField")}
            />
            <InfoRow
              Icon={Mail}
              label={t("profile.emailLabel")}
              value={user?.email}
              editing={false}
              placeholder="-"
              readOnly
              lockedLabel={t("common.fixedField")}
            />
            <InfoRow
              Icon={Phone}
              label={t("profile.phoneLabel")}
              value={editing ? editPhone : user?.phone}
              editing={editing}
              onChange={setEditPhone}
              placeholder={t("common.updating")}
              lockedLabel={t("common.fixedField")}
            />
            <InfoRow
              Icon={KeyRound}
              label={t("profile.authMethodLabel")}
              value={
                user?.googleId
                  ? t("profile.authGoogle")
                  : t("profile.authPassword")
              }
              editing={false}
              readOnly
              lockedLabel={t("common.fixedField")}
            />
          </div>
        </Motion.div>

        {/* Quick links */}
        <Motion.div
          variants={fadeUp}
          custom={4}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2"
        >
          {[
            {
              Icon: Ticket,
              title: t("profile.quickTicketsTitle"),
              desc: t("profile.quickTicketsDesc"),
              path: "/ticket",
            },
            {
              Icon: Film,
              title: t("profile.quickMoviesTitle"),
              desc: t("profile.quickMoviesDesc"),
              path: "/movie",
            },
            {
              Icon: Heart,
              title: t("profile.quickFavTitle"),
              desc: t("profile.quickFavDesc"),
              path: "/favorites",
            },
            {
              Icon: Home,
              title: t("profile.quickHomeTitle"),
              desc: t("profile.quickHomeDesc"),
              path: "/",
            },
          ].map((item) => {
            const Icon = item.Icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                className="group flex items-center gap-4 rounded-2xl border border-[#2B3444] bg-[#171D29] p-5 transition hover:border-[#F6C453]/50"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-[#F6C453] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-white transition-colors group-hover:text-[#F6C453]">
                    {item.title}
                  </p>
                  <p className="truncate text-xs text-white/60">{item.desc}</p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-white/40 transition-transform group-hover:translate-x-1 group-hover:text-[#F6C453]" />
              </Link>
            );
          })}
        </Motion.div>
      </div>

      {/* Logout modal */}
      <AnimatePresence>
        {showLogout && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 backdrop-blur-sm"
            onClick={() => setShowLogout(false)}
          >
            <Motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              className="w-full max-w-sm rounded-3xl border border-[#2B3444] bg-[#171D29] p-7 text-center shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500/15 text-red-400">
                <LogOut className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold text-white">
                {t("profile.logoutModalTitle")}
              </h3>
              <p className="mt-2 text-sm text-white/65">
                {t("profile.logoutModalDesc")}
              </p>
              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowLogout(false)}
                  className="flex-1 rounded-xl border border-[#2B3444] py-2.5 text-sm font-medium text-white/80 transition hover:bg-white/5"
                >
                  {t("common.cancel")}
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex-1 rounded-xl bg-red-500 py-2.5 text-sm font-semibold text-white transition hover:bg-red-400"
                >
                  {t("profile.logoutBtn")}
                </button>
              </div>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function resizeImage(file, size = 256) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = size;
      const ctx = canvas.getContext("2d");

      const min = Math.min(img.width, img.height);
      const sx = (img.width - min) / 2;
      const sy = (img.height - min) / 2;
      ctx.drawImage(img, sx, sy, min, min, 0, 0, size, size);

      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = reject;
    img.src = url;
  });
}
