import { useState } from "react";
// eslint-disable-next-line no-unused-vars
import { AnimatePresence, motion } from "motion/react";
import { useGoogleLogin } from "@react-oauth/google";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import {
  loginUser,
  signupUser,
  googleAuthApi,
  forgotPasswordApi,
  resetPasswordApi,
} from "../services/auth";

const EyeIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const EyeOffIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
    <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
    <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
    <line x1="2" x2="22" y1="2" y2="22" />
  </svg>
);

function Account() {
  const auth = useAuth();
  const { t, isEn, localizeError } = useLanguage();

  const [mode, setMode] = useState("login");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Form fields
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [agree, setAgree] = useState(false);

  // Forgot password
  const [forgotStep, setForgotStep] = useState(1);
  const [otp, setOtp] = useState("");

  // UI state
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const isLogin = mode === "login";
  const isForgot = mode === "forgot";

  // Google Login
  const googleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setIsGoogleLoading(true);
      setError("");
      try {
        const result = await googleAuthApi(tokenResponse.access_token);

        if (!result?.token || !result?.user) {
          throw new Error(t("account.errInvalidServer"));
        }

        auth.login(result.user, result.token);
        window.location.href = "/";
      } catch (err) {
        setError(localizeError(err.message, "account.errGoogleFailed"));
      } finally {
        setIsGoogleLoading(false);
      }
    },
    onError: () => setError(t("account.errGoogleCancelled")),
    flow: "implicit",
  });

  const resetFields = () => {
    setFullName("");
    setPhone("");
    setEmail("");
    setPassword("");
    setConfirmPassword("");
    setError("");
    setAgree(false);
  };

  const switchMode = (m) => {
    setMode(m);
    resetFields();
    setSuccessMsg("");
    setShowPassword(false);
    setShowConfirmPassword(false);
    setForgotStep(1);
    setOtp("");
  };

  // Validate form fields
  const validate = () => {
    if (isForgot) return null;
    if (!email.trim()) return t("account.errEmptyEmail");
    if (!/\S+@\S+\.\S+/.test(email)) return t("account.errInvalidEmail");
    if (!password) return t("account.errEmptyPassword");
    if (password.length < 6) return t("account.errShortPassword");
    if (!isLogin) {
      if (!fullName.trim()) return t("account.errEmptyFullName");
      if (password !== confirmPassword) return t("account.errPasswordMismatch");
      if (!agree) return t("account.errAgreeTerms");
    }
    return null;
  };

  // Submit login / signup
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsLoading(true);
    try {
      if (isLogin) {
        const result = await loginUser(email, password);

        if (!result?.token || !result?.user) {
          throw new Error(t("account.errInvalidServer"));
        }

        auth.login(result.user, result.token);
        window.location.href = "/";
      } else {
        const result = await signupUser(email, password, fullName, phone);

        if (!result?.token || !result?.user) {
          throw new Error(t("account.errInvalidServer"));
        }

        auth.login(result.user, result.token);
        window.location.href = "/";
      }
    } catch (err) {
      setError(localizeError(err.message, "common.errorGeneric"));
    } finally {
      setIsLoading(false);
    }
  };

  // Forgot Password Handlers
  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      setError(t("account.errInvalidEmail"));
      return;
    }

    setIsLoading(true);
    try {
      const result = await forgotPasswordApi(email);
      setSuccessMsg(
        isEn ? t("account.otpSentSuccess") : result.message || t("account.otpSentSuccess"),
      );
      setForgotStep(2);
    } catch (err) {
      setError(localizeError(err.message, "account.errForgotFailed"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    if (!otp.trim()) {
      setError(t("account.errEmptyOtp"));
      return;
    }
    if (!password || password.length < 6) {
      setError(t("account.errShortPassword"));
      return;
    }

    setIsLoading(true);
    try {
      const result = await resetPasswordApi(email, otp, password);
      setMode("login");
      resetFields();
      setForgotStep(1);
      setOtp("");
      setSuccessMsg(
        isEn ? t("account.resetSuccess") : result.message || t("account.resetSuccess"),
      );
    } catch (err) {
      setError(localizeError(err.message, "account.errResetFailed"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen text-white">
      <main className="w-full">
        <section className="mx-auto w-full max-w-6xl px-4 pb-12 pt-24 md:px-6 md:pt-28">
          <div className="relative overflow-hidden rounded-3xl border border-[#2B3444] bg-[#171D29] shadow-2xl">
            <div className="grid grid-cols-1 lg:grid-cols-2">
              {/* LEFT - Billboard (below form on mobile) */}
              <motion.div layout className="relative order-2 min-h-[220px] lg:order-1 lg:min-h-[600px]">
                <img
                  src="https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1200&q=80"
                  alt={t("account.heroAlt")}
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#0D1017]/95 via-[#0D1017]/75 to-[#0D1017]/40" />

                <div className="relative z-10 flex h-full items-center p-7 md:p-10">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={mode}
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -14 }}
                      transition={{ duration: 0.3 }}
                      className="max-w-lg"
                    >
                      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-[#F6C453]">
                        {t("account.brand")}
                      </p>
                      <h1 className="text-2xl font-bold leading-tight text-white md:text-4xl">
                        {isLogin
                          ? t("account.billboardLoginTitle")
                          : isForgot
                          ? t("account.billboardForgotTitle")
                          : t("account.billboardSignupTitle")}
                      </h1>
                      <p className="mt-4 text-sm leading-6 text-white/75 md:text-base">
                        {isLogin
                          ? t("account.billboardLoginDesc")
                          : isForgot
                          ? t("account.billboardForgotDesc")
                          : t("account.billboardSignupDesc")}
                      </p>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </motion.div>

              {/* RIGHT - Form (first on mobile) */}
              <div className="order-1 flex items-center justify-center bg-[#171D29] px-5 py-8 md:px-8 lg:order-2 lg:px-10">
                <motion.div
                  layout
                  className="w-full max-w-md rounded-3xl border border-[#2B3444] bg-[#0D1017]/80 px-6 py-8 shadow-xl md:px-8"
                >
                  {/* Tabs */}
                  {!isForgot && (
                    <div className="mb-6 flex rounded-full border border-[#2B3444] bg-[#171D29] p-1">
                      {["login", "signup"].map((item) => (
                        <button
                          type="button"
                          key={item}
                          onClick={() => switchMode(item)}
                          className="relative flex-1 rounded-full px-4 py-2 text-sm font-semibold"
                        >
                          {mode === item && (
                            <motion.div
                              layoutId="auth-tab"
                              className="absolute inset-0 rounded-full bg-[#F6C453]"
                              transition={{ type: "spring", stiffness: 380, damping: 30 }}
                            />
                          )}
                          <span className={`relative z-10 ${mode === item ? "text-[#0D1017]" : "text-white/80"}`}>
                            {item === "login" ? t("account.tabLogin") : t("account.tabSignup")}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={mode}
                      initial={{ opacity: 0, x: isLogin ? 20 : -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: isLogin ? -20 : 20 }}
                      transition={{ duration: 0.25 }}
                    >
                      <h2 className="text-center text-2xl font-bold text-white sm:text-3xl">
                        {isLogin
                          ? t("account.titleLogin")
                          : isForgot
                          ? t("account.titleForgot")
                          : t("account.titleSignup")}
                      </h2>
                      <p className="mt-2 text-center text-xs text-white/65 sm:text-sm">
                        {isLogin
                          ? t("account.subtitleLogin")
                          : isForgot
                          ? forgotStep === 1
                            ? t("account.subtitleForgotStep1")
                            : t("account.subtitleForgotStep2")
                          : t("account.subtitleSignup")}
                      </p>

                      {/* Error message */}
                      {error && (
                        <motion.div
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="mt-4 rounded-xl border border-red-500/40 bg-red-500/15 px-4 py-3 text-sm text-red-200"
                        >
                          {error}
                        </motion.div>
                      )}

                      {/* Success message */}
                      {successMsg && (
                        <motion.div
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="mt-4 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-sm text-emerald-200"
                        >
                          {successMsg}
                        </motion.div>
                      )}

                      {/* FORGOT PASSWORD FORM */}
                      {isForgot ? (
                        <form
                          className="mt-6 space-y-4"
                          onSubmit={forgotStep === 1 ? handleForgotSubmit : handleResetSubmit}
                          noValidate
                        >
                          {forgotStep === 1 ? (
                            <input
                              type="email"
                              placeholder={t("account.emailRegisteredPlaceholder")}
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              className="w-full rounded-xl border border-white/20 bg-white/25 px-4 py-3 text-white outline-none transition placeholder:text-white/60 focus:border-yellow-400"
                            />
                          ) : (
                            <>
                              <input
                                type="text"
                                placeholder={t("account.otpPlaceholder")}
                                value={otp}
                                onChange={(e) => setOtp(e.target.value)}
                                className="w-full rounded-xl border border-white/20 bg-white/25 px-4 py-3 text-center text-xl font-bold tracking-widest text-white outline-none transition placeholder:text-white/60 focus:border-yellow-400"
                              />
                              <div className="relative">
                                <input
                                  type={showPassword ? "text" : "password"}
                                  placeholder={t("account.newPasswordPlaceholder")}
                                  value={password}
                                  onChange={(e) => setPassword(e.target.value)}
                                  className="w-full rounded-xl border border-white/20 bg-white/25 px-4 py-3 pr-12 text-white outline-none transition placeholder:text-white/60 focus:border-yellow-400"
                                />
                                <button
                                  type="button"
                                  onClick={() => setShowPassword((p) => !p)}
                                  className="absolute right-4 top-1/2 -translate-y-1/2 text-white/70 transition hover:text-white"
                                >
                                  {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                                </button>
                              </div>
                            </>
                          )}
                          <button
                            type="submit"
                            disabled={isLoading}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#F6C453] py-3 font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e] disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {isLoading ? (
                              <>
                                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                                {t("common.processing")}
                              </>
                            ) : forgotStep === 1 ? (
                              t("account.getOtpBtn")
                            ) : (
                              t("account.changePasswordBtn")
                            )}
                          </button>

                          <p className="mt-4 text-center text-sm text-white/75">
                            <button
                              type="button"
                              onClick={() => switchMode("login")}
                              className="font-semibold text-white transition hover:text-yellow-400"
                            >
                              ← {t("account.backToLogin")}
                            </button>
                          </p>
                        </form>
                      ) : (
                        <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
                          {/* Signup-only fields */}
                          {!isLogin && (
                            <>
                              <motion.input
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                type="text"
                                placeholder={t("account.fullNamePlaceholder")}
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                className="w-full rounded-xl border border-white/20 bg-white/25 px-4 py-3 text-white outline-none transition placeholder:text-white/60 focus:border-yellow-400"
                              />
                              <motion.input
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                type="text"
                                placeholder={t("account.phonePlaceholder")}
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                className="w-full rounded-xl border border-white/20 bg-white/25 px-4 py-3 text-white outline-none transition placeholder:text-white/60 focus:border-yellow-400"
                              />
                            </>
                          )}

                          {/* Email */}
                          <input
                            type="email"
                            placeholder={t("account.emailPlaceholder")}
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full rounded-xl border border-white/20 bg-white/25 px-4 py-3 text-white outline-none transition placeholder:text-white/60 focus:border-yellow-400"
                          />

                          {/* Password */}
                          <div className="relative">
                            <input
                              type={showPassword ? "text" : "password"}
                              placeholder={t("account.passwordPlaceholder")}
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              className="w-full rounded-xl border border-white/20 bg-white/25 px-4 py-3 pr-12 text-white outline-none transition placeholder:text-white/60 focus:border-yellow-400"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((p) => !p)}
                              className="absolute right-4 top-1/2 -translate-y-1/2 text-white/70 transition hover:text-white"
                            >
                              {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                            </button>
                          </div>

                          {/* Confirm Password - signup only */}
                          {!isLogin && (
                            <motion.div
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="relative"
                            >
                              <input
                                type={showConfirmPassword ? "text" : "password"}
                                placeholder={t("account.confirmPasswordPlaceholder")}
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                className="w-full rounded-xl border border-white/20 bg-white/25 px-4 py-3 pr-12 text-white outline-none transition placeholder:text-white/60 focus:border-yellow-400"
                              />
                              <button
                                type="button"
                                onClick={() => setShowConfirmPassword((p) => !p)}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-white/70 transition hover:text-white"
                              >
                                {showConfirmPassword ? <EyeOffIcon /> : <EyeIcon />}
                              </button>
                            </motion.div>
                          )}

                          {/* Remember / Agree */}
                          {isLogin ? (
                            <div className="flex items-center justify-between gap-4 text-sm">
                              <label className="flex cursor-pointer items-center gap-2 text-white/80">
                                <input
                                  type="checkbox"
                                  checked={remember}
                                  onChange={(e) => setRemember(e.target.checked)}
                                  className="h-4 w-4 rounded border-white/30 accent-yellow-400"
                                />
                                <span>{t("account.rememberMe")}</span>
                              </label>
                              <button
                                type="button"
                                onClick={() => switchMode("forgot")}
                                className="text-yellow-400 transition hover:text-yellow-300 hover:underline"
                              >
                                {t("account.forgotPasswordLink")}
                              </button>
                            </div>
                          ) : (
                            <label className="flex cursor-pointer items-start gap-3 pt-1 text-sm text-white/80">
                              <input
                                type="checkbox"
                                checked={agree}
                                onChange={(e) => setAgree(e.target.checked)}
                                className="mt-1 h-4 w-4 rounded border-white/30 accent-yellow-400"
                              />
                              <span>
                                {t("account.agreePrefix")}{" "}
                                <span className="text-yellow-400">{t("account.agreeTerms")}</span>
                              </span>
                            </label>
                          )}

                          {/* Submit Button */}
                          <button
                            type="submit"
                            disabled={isLoading}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#F6C453] py-3 font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e] disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {isLoading ? (
                              <>
                                <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#0D1017] border-t-transparent" />
                                {t("common.processing")}
                              </>
                            ) : isLogin ? (
                              t("account.submitLogin")
                            ) : (
                              t("account.submitSignup")
                            )}
                          </button>

                          {/* Divider */}
                          <div className="flex items-center gap-3 py-1">
                            <div className="h-px flex-1 bg-white/20" />
                            <span className="text-xs text-white/70">
                              {isLogin ? t("account.dividerLogin") : t("account.dividerSignup")}
                            </span>
                            <div className="h-px flex-1 bg-white/20" />
                          </div>

                          {/* Google Button */}
                          <button
                            type="button"
                            onClick={() => googleLogin()}
                            disabled={isGoogleLoading}
                            className="flex w-full items-center justify-center gap-3 rounded-xl border border-white/30 bg-white/10 py-3 font-medium text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {isGoogleLoading ? (
                              <>
                                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                                {t("common.processing")}
                              </>
                            ) : (
                              <>
                                <svg className="h-5 w-5" viewBox="0 0 24 24">
                                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
                                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                                </svg>
                                {t("account.googleBtn")}
                              </>
                            )}
                          </button>

                          {/* Switch mode */}
                          <p className="text-center text-sm text-white/75">
                            {isLogin ? t("account.noAccount") : t("account.hasAccount")}{" "}
                            <button
                              type="button"
                              onClick={() => switchMode(isLogin ? "signup" : "login")}
                              className="font-semibold text-yellow-400 hover:underline"
                            >
                              {isLogin ? t("account.signupNow") : t("account.loginNow")}
                            </button>
                          </p>
                        </form>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </motion.div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default Account;
