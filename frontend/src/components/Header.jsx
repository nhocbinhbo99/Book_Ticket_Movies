import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import { Menu, Search, Star, X } from "lucide-react";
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
    { path: "/", name: "Trang chủ" },
    { path: "/movie", name: "Phim" },
    { path: "/news", name: "Tin điện ảnh" },
    { path: "/ticket", name: "Vé của tôi" },
  ];

  const isNavActive = (itemPath) => {
    if (itemPath === "/") return pathname === "/";
    return pathname === itemPath || pathname.startsWith(`${itemPath}/`);
  };

  return (
    <header
      className={`fixed top-0 z-50 w-full transition-all duration-300 ${
        scrolled
          ? "border-b border-[#2B3444] bg-[#0D1017]/95 shadow-xl backdrop-blur-md"
          : "bg-gradient-to-b from-[#0D1017]/90 to-transparent"
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 py-3 md:px-6 md:py-3.5">
        <div className="flex items-center justify-between gap-4">

          {/* LOGO */}
          <Link to="/" className="group flex shrink-0 items-center gap-2.5">
            <img
              src={logo}
              className="h-9 w-9 object-contain transition-transform duration-200 group-hover:scale-105"
              alt="TicketFlix Logo"
            />
            <span className="text-xl font-bold tracking-tight text-white">
              Ticket<span className="text-[#F6C453]">Flix</span>
            </span>
          </Link>

          {/* DESKTOP MENU */}
          <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => {
              const active = isNavActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-full px-4 py-1.5 text-sm transition-colors duration-200 ${
                    active
                      ? "bg-white/[0.12] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                      : "font-medium text-white/70 hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* RIGHT SECTION */}
          <div className="flex items-center gap-3 md:gap-4">

            {/* SEARCH BAR - Desktop */}
            <div ref={searchRef} className="relative hidden md:block">
              <div className={`relative transition-all duration-200 ${isSearchOpen ? "w-72 lg:w-80" : "w-56 lg:w-64"}`}>
                <input
                  type="text"
                  value={search}
                  onChange={handleSearch}
                  onFocus={() => setIsSearchOpen(true)}
                  placeholder="Tìm phim..."
                  aria-label="Tìm kiếm phim"
                  className="w-full rounded-full border border-[#2B3444] bg-[#171D29]/90 px-4 py-2 pl-9 text-sm text-white placeholder-white/45 transition focus:border-[#F6C453] focus:bg-[#171D29] focus:outline-none"
                />
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45" />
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
                            <div className="mt-1 inline-flex items-center gap-1 text-xs">
                              <Star className="h-3 w-3 fill-[#F6C453] text-[#F6C453]" />
                              <span className="font-semibold tabular-nums text-white">
                                {movie.vote_average.toFixed(1)}
                              </span>
                              <span className="text-white/45">/10</span>
                            </div>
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
                <Link
                  to="/profile"
                  aria-current={pathname === "/profile" ? "page" : undefined}
                  className={`group flex items-center gap-2.5 rounded-full border px-2 py-1 pr-3 transition ${
                    pathname === "/profile"
                      ? "border-white/25 bg-white/[0.10]"
                      : "border-white/10 bg-[#171D29] hover:border-white/25"
                  }`}
                >
                  <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-[#F6C453]/60 bg-[#0D1017]">
                    {user?.avatar ? (
                      <img src={user.avatar} alt={user.fullName} className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-xs font-bold text-[#F6C453]">
                        {user?.fullName?.charAt(0)?.toUpperCase() || "U"}
                      </span>
                    )}
                  </div>
                  <span className="max-w-[100px] truncate text-sm font-medium text-white group-hover:text-[#F6C453]">
                    {user?.fullName?.split(" ").slice(-1)[0] || user?.email?.split("@")[0]}
                  </span>
                </Link>
              ) : (
                <Link
                  to="/account"
                  className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition ${
                    pathname === "/account"
                      ? "border-[#F6C453] bg-[#F6C453] text-[#0D1017]"
                      : "border-white/20 bg-white/[0.06] text-white hover:border-white/35 hover:bg-white/[0.12]"
                  }`}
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
              className="rounded-lg border border-[#2B3444] bg-[#171D29] p-2 text-white transition hover:border-[#F6C453]/50 md:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* MOBILE MENU */}
        {mobileMenuOpen && (
          <div className="mt-3 space-y-2 rounded-2xl border border-[#2B3444] bg-[#0D1017] p-4 shadow-2xl md:hidden">
            {navItems.map((item) => {
              const active = isNavActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium transition ${
                    active
                      ? "border border-white/15 bg-white/[0.10] font-semibold text-white"
                      : "bg-[#171D29] text-white/85 hover:bg-white/5"
                  }`}
                >
                  <span>{item.name}</span>
                  {active && <span className="h-2 w-2 rounded-full bg-[#F6C453]" />}
                </Link>
              );
            })}
            {/* Mobile Auth */}
            <Link
              to={isLoggedIn ? "/profile" : "/account"}
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-center rounded-xl bg-[#F6C453] px-4 py-3 text-sm font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e]"
            >
              {isLoggedIn ? "Tài khoản của tôi" : "Đăng nhập / Đăng ký"}
            </Link>

            {/* Mobile Search */}
            <div className="pt-2">
              <div className="relative">
                <input
                  type="text"
                  value={search}
                  onChange={handleSearch}
                  placeholder="Tìm phim..."
                  aria-label="Tìm kiếm phim trên di động"
                  className="w-full rounded-xl border border-[#2B3444] bg-[#171D29] px-4 py-3 pl-10 text-sm text-white placeholder-white/45 focus:border-[#F6C453] focus:outline-none"
                />
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45" />
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

export default Header;
