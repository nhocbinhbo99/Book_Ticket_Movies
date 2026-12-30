import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  HelpCircle,
  Mail,
  MapPin,
  ShieldCheck,
  Ticket,
} from "lucide-react";
import { useLanguage } from "../context/LanguageContext";

const SUPPORT_EMAIL = "congblade92@gmail.com";
const GUIDE_ICONS = [Ticket, HelpCircle, CreditCard, ShieldCheck];
const API_URL =
  (import.meta.env.VITE_API_URL || "").replace(/\/$/, "") ||
  ((import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "")
    ? `${(import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "")}/api`
    : "/api");

function PageShell({ badge, title, subtitle, children }) {
  return (
    <div className="px-4 pb-16 pt-24 text-white sm:px-6">
      <div className="mx-auto max-w-4xl space-y-8">
        <header className="rounded-3xl border border-[#2B3444] bg-[#171D29] p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#F6C453]">
            {badge}
          </p>
          <h1 className="mt-2 text-2xl font-bold sm:text-4xl">{title}</h1>
          {subtitle && (
            <p className="mt-3 max-w-2xl text-sm leading-6 text-white/70 sm:text-base">
              {subtitle}
            </p>
          )}
        </header>
        <div className="space-y-6">{children}</div>
      </div>
    </div>
  );
}

export function HelpPage() {
  const { t } = useLanguage();
  const rawGuides = t("support.help.guides");
  const guides = Array.isArray(rawGuides) ? rawGuides : [];

  return (
    <PageShell
      badge={t("support.help.badge")}
      title={t("support.help.title")}
      subtitle={t("support.help.subtitle")}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {guides.map((item, idx) => {
          const Icon = GUIDE_ICONS[idx % GUIDE_ICONS.length];
          return (
            <div
              key={item.title}
              className="rounded-2xl border border-[#2B3444] bg-[#171D29] p-5"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-[#F6C453] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-semibold">{item.title}</h2>
              <p className="mt-2 text-sm leading-6 text-white/70">{item.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#2B3444] bg-[#171D29] p-6">
        <div>
          <h2 className="text-lg font-semibold">{t("support.help.moreTitle")}</h2>
          <p className="mt-1 text-sm text-white/70">{t("support.help.moreDesc")}</p>
        </div>
        <div className="flex gap-3">
          <Link
            to="/faq"
            className="rounded-xl border border-[#2B3444] bg-white/5 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/10"
          >
            {t("support.help.viewFaqBtn")}
          </Link>
          <Link
            to="/contact"
            className="rounded-xl bg-[#F6C453] px-4 py-2.5 text-sm font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e]"
          >
            {t("support.help.contactBtn")}
          </Link>
        </div>
      </div>
    </PageShell>
  );
}

export function FaqPage() {
  const [openIndex, setOpenIndex] = useState(0);
  const { t } = useLanguage();
  const rawFaqs = t("support.faq.items");
  const faqs = Array.isArray(rawFaqs) ? rawFaqs : [];

  return (
    <PageShell
      badge={t("support.faq.badge")}
      title={t("support.faq.title")}
      subtitle={t("support.faq.subtitle")}
    >
      <div className="space-y-3">
        {faqs.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={item.q}
              className="overflow-hidden rounded-2xl border border-[#2B3444] bg-[#171D29]"
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-semibold transition hover:bg-white/5"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-[#F6C453] transition-transform ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {isOpen && (
                <div className="border-t border-[#2B3444] px-5 py-4 text-sm leading-6 text-white/75">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </PageShell>
  );
}

export function ContactPage() {
  const { t, localizeError } = useLanguage();
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      message: form.message.trim(),
    };
    if (!payload.name || !payload.email || !payload.message) return;

    setSubmitting(true);
    setSubmitted(false);
    setError("");
    try {
      const res = await fetch(`${API_URL}/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || t("support.contact.errSend"));
      }
      setSubmitted(true);
      setForm({ name: "", email: "", message: "" });
    } catch (err) {
      setError(localizeError(err.message, "support.contact.errNetwork"));
    } finally {
      setSubmitting(false);
    }
  };

  const mailtoFallback = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
    `${t("support.contact.subjectPrefix")} ${form.name.trim() || t("support.contact.defaultSender")}`,
  )}&body=${encodeURIComponent(
    `${form.message.trim()}\n\n${t("support.contact.replyEmailPrefix")} ${form.email.trim()}`,
  )}`;

  return (
    <PageShell
      badge={t("support.contact.badge")}
      title={t("support.contact.title")}
      subtitle={t("support.contact.subtitle")}
    >
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-[#2B3444] bg-[#171D29] p-6">
          <h2 className="text-xl font-semibold">{t("support.contact.infoTitle")}</h2>
          <div className="space-y-3 text-sm text-white/80">
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#F6C453]" />
              <span>
                {t("support.contact.supportEmailLabel")}{" "}
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="font-medium text-[#F6C453] hover:underline"
                >
                  {SUPPORT_EMAIL}
                </a>
              </span>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#F6C453]" />
              <span>{t("support.contact.addressLabel")}</span>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-[#2B3444] bg-[#171D29] p-6"
        >
          <h2 className="text-xl font-semibold">{t("support.contact.formTitle")}</h2>
          {submitted ? (
            <div className="flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold">{t("support.contact.sentTitle")}</p>
                <p className="mt-1 text-emerald-200/80">
                  {t("support.contact.sentDesc")}
                </p>
              </div>
            </div>
          ) : null}

          {error ? (
            <div className="flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold">{error}</p>
                <p className="mt-1 text-rose-200/80">
                  {t("support.contact.fallbackPrefix")}{" "}
                  <a
                    href={mailtoFallback}
                    className="font-semibold text-[#F6C453] underline"
                  >
                    {SUPPORT_EMAIL}
                  </a>
                  .
                </p>
              </div>
            </div>
          ) : null}

          <div>
            <label htmlFor="contact-name" className="mb-1.5 block text-sm text-white/75">
              {t("support.contact.nameLabel")}
            </label>
            <input
              id="contact-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder={t("support.contact.namePlaceholder")}
              className="w-full rounded-xl border border-[#2B3444] bg-[#0D1017] px-4 py-2.5 text-sm text-white outline-none focus:border-[#F6C453]"
            />
          </div>

          <div>
            <label htmlFor="contact-email" className="mb-1.5 block text-sm text-white/75">
              {t("support.contact.emailLabel")}
            </label>
            <input
              id="contact-email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              placeholder={t("support.contact.emailPlaceholder")}
              className="w-full rounded-xl border border-[#2B3444] bg-[#0D1017] px-4 py-2.5 text-sm text-white outline-none focus:border-[#F6C453]"
            />
          </div>

          <div>
            <label htmlFor="contact-msg" className="mb-1.5 block text-sm text-white/75">
              {t("support.contact.msgLabel")}
            </label>
            <textarea
              id="contact-msg"
              rows={4}
              required
              value={form.message}
              onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
              placeholder={t("support.contact.msgPlaceholder")}
              className="w-full rounded-xl border border-[#2B3444] bg-[#0D1017] px-4 py-2.5 text-sm text-white outline-none focus:border-[#F6C453]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#F6C453] px-5 py-3 text-sm font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? t("support.contact.sendingBtn") : t("support.contact.sendBtn")}
          </button>
        </form>
      </div>
    </PageShell>
  );
}

export function TermsPage() {
  const { t } = useLanguage();
  return (
    <PageShell
      badge={t("support.terms.badge")}
      title={t("support.terms.title")}
      subtitle={t("support.terms.subtitle")}
    >
      <div className="space-y-5 rounded-2xl border border-[#2B3444] bg-[#171D29] p-6 text-sm leading-7 text-white/80">
        <section>
          <h2 className="text-lg font-semibold text-white">{t("support.terms.s1Title")}</h2>
          <p className="mt-1">{t("support.terms.s1Body")}</p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-white">{t("support.terms.s2Title")}</h2>
          <p className="mt-1">{t("support.terms.s2Body")}</p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-white">{t("support.terms.s3Title")}</h2>
          <p className="mt-1">{t("support.terms.s3Body")}</p>
        </section>
      </div>
    </PageShell>
  );
}

export function PrivacyPage() {
  const { t } = useLanguage();
  return (
    <PageShell
      badge={t("support.privacy.badge")}
      title={t("support.privacy.title")}
      subtitle={t("support.privacy.subtitle")}
    >
      <div className="space-y-5 rounded-2xl border border-[#2B3444] bg-[#171D29] p-6 text-sm leading-7 text-white/80">
        <section>
          <h2 className="text-lg font-semibold text-white">{t("support.privacy.s1Title")}</h2>
          <p className="mt-1">{t("support.privacy.s1Body")}</p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-white">{t("support.privacy.s2Title")}</h2>
          <p className="mt-1">{t("support.privacy.s2Body")}</p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-white">{t("support.privacy.s3Title")}</h2>
          <p className="mt-1">
            {t("support.privacy.s3Prefix")}{" "}
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="font-semibold text-[#F6C453] hover:underline"
            >
              {SUPPORT_EMAIL}
            </a>
            .
          </p>
        </section>
      </div>
    </PageShell>
  );
}

export function PaymentPolicyPage() {
  const { t } = useLanguage();
  return (
    <PageShell
      badge={t("support.paymentPolicy.badge")}
      title={t("support.paymentPolicy.title")}
      subtitle={t("support.paymentPolicy.subtitle")}
    >
      <div className="space-y-5 rounded-2xl border border-[#2B3444] bg-[#171D29] p-6 text-sm leading-7 text-white/80">
        <section>
          <h2 className="text-lg font-semibold text-white">
            {t("support.paymentPolicy.s1Title")}
          </h2>
          <p className="mt-1">{t("support.paymentPolicy.s1Body")}</p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-white">
            {t("support.paymentPolicy.s2Title")}
          </h2>
          <p className="mt-1">{t("support.paymentPolicy.s2Body")}</p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-white">
            {t("support.paymentPolicy.s3Title")}
          </h2>
          <p className="mt-1">{t("support.paymentPolicy.s3Body")}</p>
        </section>
      </div>
    </PageShell>
  );
}
