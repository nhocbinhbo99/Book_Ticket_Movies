import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import logo from "../assets/logo.png";
import { searchMovies } from "../utils/searchMovies";
import { useAuth } from "../context/AuthContext";

function Header() {
  const { user, isLoggedIn } = useAuth();
  const [search, setSearch] = useState("");
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const searchRef = useRef(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Clear search & close menus on route change
  useEffect(() => {
    setSearch("");
    setResults([]);
    setIsSearchOpen(false);
    setMobileMenuOpen(false);
  }, [pathname]);

  // Detect scroll for header background
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close search on click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setIsSearchOpen(false);
        setResults([]);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Search realtime
  useEffect(() => {
    const trimmed = search.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setIsSearching(false);
      return undefined;
    }

    setIsSearching(true);
    const debounce = setTimeout(async () => {
      try {
        const data = await searchMovies(trimmed);
        setResults(Array.isArray(data) ? data.slice(0, 6) : []);
      } finally {
        setIsSearching(false);
      }
    }, 350);

    return () => clearTimeout(debounce);
  }, [search]);

  const handleSearch = (e) => {
    setSearch(e.target.value);
    setIsSearchOpen(true);
  };

  const handleMovieClick = (movieId) => {
    navigate(`/movie/${movieId}`);
    setSearch("");
    setResults([]);
    setIsSearchOpen(false);
  };

  const navItems = [
    { path: "/", name: "Trang chủ", icon: "" },
    { path: "/movie", name: "Phim", icon: "" },
    { path: "/news", name: "Tin điện ảnh", icon: "" },
    { path: "/ticket", name: "Vé của tôi", icon: "" },
  ];

  return (
    <header
      className={`fixed top-0 w-full z-50 transition-all duration-300 ${scrolled
        ? "bg-black/95 backdrop-blur-md shadow-2xl"
        : "bg-gradient-to-b from-black/80 to-transparent"
        }`}
    >
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-3 md:py-4">
        <div className="flex items-center justify-between">

          {/* LOGO */}
          <Link to="/" className="flex items-center gap-2 group">
            <div className="relative">
              <img src={logo} className="w-10 h-10 object-contain transition-transform duration-300 group-hover:scale-110" alt="Logo" />
              <div className="absolute inset-0 bg-yellow-400 rounded-full blur-xl opacity-0 group-hover:opacity-20 transition-opacity duration-300" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-white to-yellow-400 bg-clip-text text-transparent group-hover:from-yellow-400 group-hover:to-white transition-all duration-300">
              TicketFlix
            </span>
          </Link>

          {/* DESKTOP MENU */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className="relative px-4 py-2 text-gray-300 hover:text-yellow-400 transition-colors duration-300 group"
              >
                <span className="flex items-center gap-2">
                  <span className="text-lg">{item.icon}</span>
                  <span className="font-medium">{item.name}</span>
                </span>
                <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gradient-to-r from-yellow-500 to-red-500 group-hover:w-full transition-all duration-300" />
              </Link>
            ))}
          </nav>

          {/* RIGHT SECTION */}
          <div className="flex items-center gap-3 md:gap-4">

            {/* SEARCH BAR - Desktop */}
            <div ref={searchRef} className="hidden md:block relative">
              <div className={`relative transition-all duration-300 ${isSearchOpen ? "w-80" : "w-64"}`}>
                <input
                  type="text"
                  value={search}
                  onChange={handleSearch}
                  onFocus={() => setIsSearchOpen(true)}
                  placeholder="Tìm phim..."
                  className="w-full bg-white/10 backdrop-blur-sm border border-white/20 rounded-full px-4 py-2 pl-10 text-sm text-white placeholder-gray-400 focus:outline-none focus:border-yellow-500 focus:bg-black/50 transition-all duration-300"
                />
                <svg
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>

              {/* SEARCH RESULTS DROPDOWN */}
              {isSearchOpen && search.trim().length >= 2 && (
                <div className="absolute right-0 top-full z-50 mt-2 w-96 overflow-hidden rounded-2xl border border-[#2B3444] bg-[#171D29] shadow-2xl">
                  <div className="border-b border-[#2B3444] px-4 py-2">
                    <p className="text-xs font-medium text-white/60">Kết quả tìm kiếm</p>
                  </div>
                  {isSearching ? (
                    <p className="px-4 py-5 text-center text-sm text-white/65">
                      Đang tìm phim…
                    </p>
                  ) : results.length === 0 ? (
                    <p className="px-4 py-5 text-center text-sm text-white/65">
                      Không tìm thấy phim phù hợp với “{search.trim()}”.
                    </p>
                  ) : (
                    results.map((movie) => (
                      <button
                        type="button"
                        key={movie.id}
                        onClick={() => handleMovieClick(movie.id)}
                        className="group flex w-full gap-3 p-3 text-left transition hover:bg-white/5"
                      >
                        <img
                          src={
                            movie.poster_path
                              ? `https://image.tmdb.org/t/p/w200${movie.poster_path}`
                              : "https://via.placeholder.com/80x120?text=No+Image"
                          }
                          alt={movie.title}
                          className="h-16 w-12 rounded-lg object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-white group-hover:text-[#F6C453]">
                            {movie.title}
                          </p>
                          <p className="mt-1 text-xs text-gray-400">
                            {movie.release_date?.split("-")[0] || "Sắp chiếu"}
                          </p>
                          {movie.vote_average > 0 && (
                            <p className="mt-1 text-xs text-[#F6C453]">
                              {movie.vote_average.toFixed(1)}/10
                            </p>
                          )}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* USER MENU */}
            <div className="relative hidden md:block">
              {isLoggedIn ? (
                // ── Đã đăng nhập: icon + tên → /profile ──
                <Link
                  to="/profile"
                  className="flex items-center gap-2.5 group"
                >
                  <div className="bg-gradient-to-r from-yellow-500 to-red-500 p-0.5 rounded-full
                                  group-hover:shadow-lg group-hover:scale-105 transition-all duration-300">
                    <div className="bg-gray-800 w-9 h-9 rounded-full flex items-center justify-center overflow-hidden">
                      {user?.avatar ? (
                        <img src={user.avatar} alt={user.fullName} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-yellow-400 font-bold text-sm">
                          {user?.fullName?.charAt(0)?.toUpperCase() || "U"}
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="text-sm font-medium text-white/90 group-hover:text-yellow-400 transition-colors max-w-[100px] truncate">
                    {user?.fullName?.split(" ").slice(-1)[0] || user?.email?.split("@")[0]}
                  </span>
                </Link>
              ) : (
                // ── Chưa đăng nhập: nút pill → /account ──
                <Link
                  to="/account"
                  className="px-4 py-2 rounded-full border border-yellow-500/50 text-yellow-400
                             hover:bg-yellow-500/10 font-medium text-sm transition-all duration-300
                             hover:border-yellow-400 whitespace-nowrap"
                >
                  Đăng nhập / Đăng ký
                </Link>
              )}
            </div>


            {/* MOBILE MENU BUTTON */}
            <button
              type="button"
              aria-label={mobileMenuOpen ? "Đóng menu" : "Mở menu"}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="rounded-lg bg-white/10 p-2 transition-colors hover:bg-white/20 md:hidden"
            >
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {mobileMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* MOBILE MENU */}
        {mobileMenuOpen && (
          <div className="mt-3 space-y-2 rounded-2xl border border-[#2B3444] bg-[#0D1017] p-4 shadow-2xl md:hidden">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 transition-all duration-300 group"
              >
                <span className="text-xl">{item.icon}</span>
                <span className="text-white font-medium group-hover:text-yellow-400 transition-colors">
                  {item.name}
                </span>
              </Link>
            ))}
            {/* Mobile Auth */}
            <Link
              to={isLoggedIn ? "/profile" : "/account"}
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-center gap-3 px-4 py-3 rounded-xl border border-yellow-500/40 bg-yellow-500/10 hover:bg-yellow-500/20 transition-all duration-300"
            >
              <span className="text-white font-semibold text-sm">
                {isLoggedIn ? "Tài khoản" : "Đăng nhập / Đăng ký"}
              </span>
            </Link>

            {/* Mobile Search */}
            <div className="px-4 pt-2">
              <div className="relative">
                <input
                  type="text"
                  value={search}
                  onChange={handleSearch}
                  placeholder="Tìm phim..."
                  className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 pl-10 text-sm text-white placeholder-gray-400 focus:outline-none focus:border-yellow-500"
                />
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

export default Header;
