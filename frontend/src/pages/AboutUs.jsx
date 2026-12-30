import { Link } from "react-router-dom";
import { Code2, Database, QrCode, Radio, ShieldCheck, Ticket } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";

const HIGHLIGHT_ICONS = [Radio, QrCode, Database, ShieldCheck];

function AboutUs() {
  const { t } = useLanguage();
  const rawHighlights = t("about.highlights");
  const highlights = Array.isArray(rawHighlights) ? rawHighlights : [];

  return (
    <div className="px-4 pb-16 pt-24 text-white sm:px-6">
      <div className="mx-auto max-w-5xl space-y-8">
        {/* Hero */}
        <section className="rounded-3xl border border-[#2B3444] bg-[#171D29] p-7 sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#F6C453]">
            {t("about.kicker")}
          </p>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
            {t("about.title")}
          </h1>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-white/75 sm:text-base">
            {t("about.desc")}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/movie"
              className="inline-flex items-center gap-2 rounded-xl bg-[#F6C453] px-5 py-2.5 text-sm font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e]"
            >
              <Ticket className="h-4 w-4" />
              {t("about.exploreBtn")}
            </Link>
            <a
              href="https://github.com/nhocbinhbo99/Book_Ticket_Movies"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-[#2B3444] bg-white/5 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-white/10"
            >
              <Code2 className="h-4 w-4 text-[#F6C453]" />
              {t("about.sourceBtn")}
            </a>
          </div>
        </section>

        {/* Architecture & Features */}
        <section className="grid gap-4 sm:grid-cols-2">
          {highlights.map((item, idx) => {
            const Icon = HIGHLIGHT_ICONS[idx % HIGHLIGHT_ICONS.length];
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-[#2B3444] bg-[#171D29] p-6"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-[#F6C453] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-lg font-semibold">{item.title}</h2>
                <p className="mt-2 text-sm leading-6 text-white/70">{item.desc}</p>
              </div>
            );
          })}
        </section>

        {/* Contact CTA */}
        <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#2B3444] bg-[#171D29] p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold">{t("about.contactHeading")}</h2>
            <p className="mt-1 text-sm text-white/70">
              Email:{" "}
              <a
                href="mailto:congblade92@gmail.com"
                className="font-medium text-[#F6C453] hover:underline"
              >
                congblade92@gmail.com
              </a>{" "}
              · {t("about.contactLocation")}
            </p>
          </div>
          <Link
            to="/contact"
            className="rounded-xl bg-[#F6C453] px-5 py-2.5 text-sm font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e]"
          >
            {t("about.contactNow")}
          </Link>
        </section>
      </div>
    </div>
  );
}

export default AboutUs;
