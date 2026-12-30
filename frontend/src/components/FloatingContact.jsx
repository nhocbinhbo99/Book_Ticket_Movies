import { useState } from "react";
import { Link } from "react-router-dom";
import { Headset, HelpCircle, Mail, MessageSquare, X } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";

const FloatingContact = () => {
  const [open, setOpen] = useState(false);
  const { t } = useLanguage();

  return (
    <div className="fixed bottom-20 right-5 z-50 lg:bottom-6">
      {open && (
        <div className="mb-3 w-72 overflow-hidden rounded-2xl border border-[#2B3444] bg-[#171D29] text-white shadow-2xl">
          <div className="border-b border-[#2B3444] bg-[#0D1017]/80 px-4 py-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#F6C453]">
              {t("floatingContact.badge")}
            </p>
            <h3 className="mt-0.5 text-sm font-bold text-white">
              {t("floatingContact.title")}
            </h3>
          </div>

          <div className="space-y-2 p-3 text-sm">
            <Link
              to="/help"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 rounded-xl border border-[#2B3444] bg-[#0D1017]/60 px-3.5 py-2.5 transition hover:border-[#F6C453]/50 hover:bg-white/5"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.05] text-[#F6C453] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                <HelpCircle className="h-4 w-4" />
              </div>
              <div>
                <p className="font-semibold text-white">{t("floatingContact.guideTitle")}</p>
                <p className="text-xs text-white/60">{t("floatingContact.guideDesc")}</p>
              </div>
            </Link>

            <Link
              to="/faq"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 rounded-xl border border-[#2B3444] bg-[#0D1017]/60 px-3.5 py-2.5 transition hover:border-[#F6C453]/50 hover:bg-white/5"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.05] text-[#F6C453] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                <MessageSquare className="h-4 w-4" />
              </div>
              <div>
                <p className="font-semibold text-white">{t("floatingContact.faqTitle")}</p>
                <p className="text-xs text-white/60">{t("floatingContact.faqDesc")}</p>
              </div>
            </Link>

            <Link
              to="/contact"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 rounded-xl border border-[#2B3444] bg-[#0D1017]/60 px-3.5 py-2.5 transition hover:border-[#F6C453]/50 hover:bg-white/5"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.05] text-[#F6C453] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                <Mail className="h-4 w-4" />
              </div>
              <div>
                <p className="font-semibold text-white">{t("floatingContact.contactTitle")}</p>
                <p className="text-xs text-white/60">congblade92@gmail.com</p>
              </div>
            </Link>
          </div>
        </div>
      )}

      <button
        type="button"
        aria-label={open ? t("floatingContact.closeAria") : t("floatingContact.openAria")}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex h-12 w-12 items-center justify-center rounded-full border border-[#2B3444] bg-[#171D29] text-[#F6C453] shadow-xl transition hover:border-[#F6C453] hover:bg-[#1e2636]"
      >
        {open ? <X className="h-5 w-5" /> : <Headset className="h-5 w-5" />}
      </button>
    </div>
  );
};

export default FloatingContact;
