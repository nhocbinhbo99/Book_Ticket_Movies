import { useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";

import Header from "./components/Header";
import Footer from "./components/Footer";
import FloatingContact from "./components/FloatingContact";
import LightRays from "./components/LightRays";
import Home from "./pages/Home";
import MovieDetail from "./pages/MovieDetail";
import Account from "./pages/Account";
import Movie from "./pages/Movie";
import TicketBooking from "./pages/TicketBooking";
import CinemaNews from "./pages/CinemaNews";
import Tickets from "./pages/Tickets";
import AboutUs from "./pages/AboutUs";
import PaymentPage from "./pages/PaymentPage";
import MyTicketDetail from "./pages/MyTicketDetail";
import ProfilePage from "./pages/ProfilePage";
import PaymentResult from "./pages/PaymentResult";
import Favorites from "./pages/Favorites";
import {
  ContactPage,
  FaqPage,
  HelpPage,
  PaymentPolicyPage,
  PrivacyPage,
  TermsPage,
} from "./pages/SupportPages";

function ScrollToTop() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname, search]);

  return null;
}

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <div className="relative min-h-screen bg-[#0D1017] text-white">
        {/* Background Light Effect (behind all page content) */}
        <div className="fixed inset-0 z-0 pointer-events-none">
          <LightRays
            raysOrigin="top-center"
            raysColor="#ffffff"
            raysSpeed={1}
            lightSpread={0.6}
            rayLength={3}
            followMouse={true}
            mouseInfluence={0.1}
          />
        </div>
        <div className="relative z-10 flex min-h-screen flex-col">
          <Header />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/account" element={<Account />} />
              <Route path="/movie" element={<Movie />} />
              <Route path="/movie/:id" element={<MovieDetail />} />
              <Route path="/movie/ticketbooking/:id" element={<TicketBooking />} />
              <Route path="/ticket" element={<Tickets />} />
              <Route path="/about" element={<AboutUs />} />
              <Route path="/payment" element={<PaymentPage />} />
              <Route path="/news" element={<CinemaNews />} />
              <Route path="/my-ticket-detail" element={<MyTicketDetail />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/favorites" element={<Favorites />} />
              <Route path="/payment-result" element={<PaymentResult />} />
              <Route path="/help" element={<HelpPage />} />
              <Route path="/faq" element={<FaqPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/payment-policy" element={<PaymentPolicyPage />} />
            </Routes>
          </main>
          <Footer />
          <FloatingContact />
        </div>
      </div>
    </BrowserRouter>
  );
}

export default App;
