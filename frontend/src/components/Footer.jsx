import logo from "../assets/logo.png";
import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";

function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="mt-10 border-t border-[#2B3444] bg-[#0D1017] text-gray-300">
      {/* TOP */}
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-6 py-10 md:flex-row">
        {/* LOGO + DESC */}
        <div className="md:w-1/3">
          <div className="mb-4 flex items-center gap-3">
            <img src={logo} alt="TicketFlix" className="h-14 w-14 object-contain" />
            <span className="text-2xl font-semibold text-white">
              {t("common.appName")}
            </span>
          </div>
          <p className="text-sm leading-6 text-gray-400">
            {t("footer.description")}
          </p>
        </div>

        {/* COLUMNS */}
        <div className="grid grid-cols-2 gap-8 md:w-2/3 md:grid-cols-3">
          {/* ABOUT */}
          <div>
            <h3 className="mb-3 font-semibold text-[#F6C453]">
              {t("footer.aboutTitle")}
            </h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/about" className="transition hover:text-[#F6C453]">{t("footer.aboutLink")}</Link></li>
              <li><Link to="/movie" className="transition hover:text-[#F6C453]">{t("footer.moviesLink")}</Link></li>
              <li><Link to="/news" className="transition hover:text-[#F6C453]">{t("footer.newsLink")}</Link></li>
            </ul>
          </div>

          {/* SUPPORT */}
          <div>
            <h3 className="mb-3 font-semibold text-[#F6C453]">
              {t("footer.supportTitle")}
            </h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/help" className="transition hover:text-[#F6C453]">{t("footer.helpLink")}</Link></li>
              <li><Link to="/contact" className="transition hover:text-[#F6C453]">{t("footer.contactLink")}</Link></li>
              <li><Link to="/faq" className="transition hover:text-[#F6C453]">{t("footer.faqLink")}</Link></li>
            </ul>
          </div>

          {/* LEGAL */}
          <div>
            <h3 className="mb-3 font-semibold text-[#F6C453]">
              {t("footer.legalTitle")}
            </h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/terms" className="transition hover:text-[#F6C453]">{t("footer.termsLink")}</Link></li>
              <li><Link to="/privacy" className="transition hover:text-[#F6C453]">{t("footer.privacyLink")}</Link></li>
              <li><Link to="/payment-policy" className="transition hover:text-[#F6C453]">{t("footer.paymentPolicyLink")}</Link></li>
            </ul>
          </div>
        </div>
      </div>

      {/* CONTACT */}
      <div className="border-t border-[#2B3444]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-6 text-sm md:flex-row">
          <div>
            <span className="text-[#F6C453]">{t("footer.addressLabel")}</span> {t("footer.addressValue")}
          </div>

          <div>
            <span className="text-[#F6C453]">{t("footer.emailLabel")}</span>{" "}
            <a
              href="mailto:congblade92@gmail.com"
              className="transition hover:text-[#F6C453] hover:underline"
            >
              congblade92@gmail.com
            </a>
          </div>
        </div>
      </div>

      {/* BOTTOM */}
      <div className="pb-5 text-center text-xs text-gray-500">
        © {new Date().getFullYear()} {t("common.appName")}. {t("footer.copyright")}
      </div>
    </footer>
  );
}

export default Footer;
