// src/components/Navbar.jsx
import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShoppingCart, Menu, X, Briefcase, Search, Loader2, Zap, Users } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const API_BASE = import.meta.env.VITE_SERVER_ROUTE || "http://localhost:8800/";

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, isWorkSeeker, isAgent, logout } = useAuth();
  const navigate = useNavigate();
  const [cartCount, setCartCount] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showMobileSearch, setShowMobileSearch] = useState(false);

  // Search dropdown state
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const searchRef = useRef(null);
  const mobileSearchRef = useRef(null);

  // Get the correct dashboard link based on user type
  const getDashboardLink = () => {
    if (isAdmin) return '/admin';
    if (isWorkSeeker) return '/workseeker/dashboard';
    if (isAgent) return '/agent/dashboard';
    return '/dashboard';
  };

  const getDashboardLabel = () => {
    if (isAdmin) return 'Admin Panel';
    if (isWorkSeeker) return 'My Jobs';
    if (isAgent) return 'Agent Dashboard';
    return 'My Orders';
  };

  // Search services from both instant and permanent
  useEffect(() => {
    const searchServices = async () => {
      if (searchQuery.trim().length < 2) {
        setSearchResults([]);
        setShowDropdown(false);
        return;
      }

      setIsSearching(true);
      try {
        // Fetch from both instant and permanent services
        const [instantRes, permanentRes] = await Promise.all([
          fetch(`${API_BASE}api/services?serviceType=instant&search=${encodeURIComponent(searchQuery)}&limit=5`),
          fetch(`${API_BASE}api/services?serviceType=permanent&search=${encodeURIComponent(searchQuery)}&limit=5`)
        ]);

        const [instantData, permanentData] = await Promise.all([
          instantRes.json(),
          permanentRes.json()
        ]);

        const results = [
          ...(instantData.services || []).map(s => ({ ...s, type: 'instant' })),
          ...(permanentData.services || []).map(s => ({ ...s, type: 'permanent' }))
        ];

        setSearchResults(results);
        setShowDropdown(results.length > 0 || searchQuery.trim().length >= 2);
      } catch (err) {
        console.error("Search error:", err);
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    };

    const debounceTimer = setTimeout(searchServices, 300);
    return () => clearTimeout(debounceTimer);
  }, [searchQuery]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target) &&
        mobileSearchRef.current && !mobileSearchRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Handle search form submit
  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/instant-services?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
      setShowDropdown(false);
      setShowMobileSearch(false);
      setMobileMenuOpen(false);
    }
  };

  // Handle clicking a search result
  const handleResultClick = (service) => {
    const path = '/service';
    navigate(`${path}/${service.slug || service._id}`);
    setSearchQuery("");
    setShowDropdown(false);
    setShowMobileSearch(false);
    setMobileMenuOpen(false);
  };

  // Search Results Dropdown Component
  const SearchDropdown = ({ isMobile = false }) => (
    <div className={`absolute ${isMobile ? 'left-0 right-0' : 'left-0 right-0'} top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-80 overflow-y-auto`}>
      {isSearching ? (
        <div className="flex items-center justify-center py-4">
          <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
          <span className="ml-2 text-gray-500 text-sm">Searching...</span>
        </div>
      ) : searchResults.length > 0 ? (
        <>
          {searchResults.map((service) => (
            <button
              key={service._id}
              onClick={() => handleResultClick(service)}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition text-left border-b border-gray-100 last:border-b-0"
            >
              {/* Service Image or Icon */}
              <div className="w-12 h-12 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                {service.image ? (
                  <img src={service.image} alt={service.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    {service.type === 'instant' ? (
                      <Zap className="w-5 h-5 text-blue-500" />
                    ) : (
                      <Users className="w-5 h-5 text-green-500" />
                    )}
                  </div>
                )}
              </div>

              {/* Service Info */}
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900 truncate">{service.title}</p>
                <div className="flex items-center gap-2 text-xs">
                  <span className={`px-1.5 py-0.5 rounded ${service.type === 'instant'
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-green-100 text-green-700'
                    }`}>
                    {service.type === 'instant' ? 'Instant' : 'Permanent'}
                  </span>
                  <span className="text-gray-500">{service.category?.name}</span>
                </div>
              </div>

              {/* Price */}
              <div className="text-right flex-shrink-0">
                <p className="font-semibold text-blue-600">₹{service.basePrice}</p>
              </div>
            </button>
          ))}

          {/* View All Results */}
          <button
            onClick={handleSearch}
            className="w-full py-3 text-center text-blue-600 hover:bg-blue-50 font-medium text-sm border-t border-gray-100"
          >
            View all results for "{searchQuery}"
          </button>
        </>
      ) : (
        <div className="py-4 text-center text-gray-500 text-sm">
          No services found for "{searchQuery}"
        </div>
      )}
    </div>
  );

  // Update cart count from localStorage
  useEffect(() => {
    const updateCartCount = () => {
      const stored = localStorage.getItem("workhive_cart");
      if (stored) {
        const items = JSON.parse(stored);
        const count = items.reduce((sum, item) => sum + item.quantity, 0);
        setCartCount(count);
      } else {
        setCartCount(0);
      }
    };

    // Initial load
    updateCartCount();

    // Listen for storage changes (from other tabs or from ServiceDetail)
    window.addEventListener("storage", updateCartCount);

    // Custom event for same-tab updates
    window.addEventListener("cartUpdated", updateCartCount);

    return () => {
      window.removeEventListener("storage", updateCartCount);
      window.removeEventListener("cartUpdated", updateCartCount);
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <nav className="bg-white shadow-md fixed top-0 left-0 w-full z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex justify-between items-center">

        {/* LEFT SIDE: Logo + Navigation Links */}
        <div className="flex items-center space-x-8">
          {/* Company Name / Logo */}
          <div className="text-xl sm:text-2xl font-bold text-blue-600">
            <Link to="/">
              WorkHive <span className="text-gray-800 hidden sm:inline">Company</span>
            </Link>
          </div>

          {/* Navigation Links - Desktop */}
          <div className="hidden md:flex items-center space-x-6">
            <Link className="hover:text-blue-600 font-medium" to="/">Home</Link>

            {/* Services Dropdown */}
            <div className="relative group">
              <button className="hover:text-blue-600 font-medium px-2">
                Services
              </button>

              {/* Dropdown */}
              <div className="absolute top-full left-0 min-w-[180px] bg-white shadow-lg rounded-md opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 ease-in-out z-50 pointer-events-none group-hover:pointer-events-auto">
                <Link
                  className="block px-4 py-2 hover:bg-blue-100 whitespace-nowrap"
                  to="/instant-services"
                >
                  Instant Services
                </Link>
                <Link
                  className="block px-4 py-2 hover:bg-blue-100 whitespace-nowrap"
                  to="/permanent-services"
                >
                  Permanent Services
                </Link>
                <hr className="my-1" />
                <Link
                  className="block px-4 py-2 hover:bg-green-100 whitespace-nowrap text-green-700 font-medium"
                  to="/workseeker"
                >
                  Become a Service Provider
                </Link>
              </div>
            </div>

            {/* Admin Link - only visible to admins */}
            {isAdmin && (
              <Link className="hover:text-blue-600 font-medium text-purple-600" to="/admin">
                Admin Panel
              </Link>
            )}

            {/* Work Seeker Dashboard Link */}
            {isWorkSeeker && (
              <Link className="hover:text-blue-600 font-medium text-green-600 flex items-center gap-1" to="/workseeker/dashboard">
                <Briefcase className="w-4 h-4" />
                My Jobs
              </Link>
            )}
          </div>
        </div>

        {/* CENTER: Search Bar - Desktop */}
        <div className="hidden lg:flex flex-1 max-w-md mx-4 relative" ref={searchRef}>
          <form onSubmit={handleSearch} className="w-full">
            <div className="relative">
              <input
                type="text"
                placeholder="Search services..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => searchQuery.trim().length >= 2 && setShowDropdown(true)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              />
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              {isSearching && (
                <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 animate-spin text-blue-500" />
              )}
            </div>
          </form>

          {/* Search Results Dropdown */}
          {showDropdown && searchQuery.trim().length >= 2 && (
            <SearchDropdown />
          )}
        </div>

        {/* RIGHT SIDE: Search icon (mobile) + Cart + Auth Section */}
        <div className="flex items-center space-x-2 sm:space-x-4">
          {/* Search Icon - Mobile/Tablet */}
          <button
            onClick={() => setShowMobileSearch(!showMobileSearch)}
            className="lg:hidden p-2 hover:bg-gray-100 rounded-lg transition"
          >
            <Search className="w-5 h-5 text-gray-700" />
          </button>

          {/* Cart - Always visible */}
          <Link
            to="/cart"
            className="relative p-2 hover:bg-gray-100 rounded-lg transition"
          >
            <ShoppingCart className="w-6 h-6 text-gray-700" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-blue-600 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center font-medium">
                {cartCount > 9 ? "9+" : cartCount}
              </span>
            )}
          </Link>

          {isAuthenticated ? (
            <>
              {/* User Info - Desktop */}
              <div className="hidden sm:flex items-center space-x-3">
                <Link
                  to={getDashboardLink()}
                  className="flex items-center space-x-2 hover:bg-gray-100 px-3 py-2 rounded-lg transition"
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-semibold ${isWorkSeeker ? 'bg-green-600' : isAdmin ? 'bg-purple-600' : 'bg-blue-600'
                    }`}>
                    {user?.name?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <div className="flex flex-col">
                    <span className="text-gray-700 font-medium text-sm">
                      {user?.name}
                    </span>
                    <span className="text-xs text-gray-500">{getDashboardLabel()}</span>
                  </div>
                </Link>
              </div>

              {/* Logout Button */}
              <button
                onClick={handleLogout}
                className="hidden sm:block text-white font-medium bg-red-500 px-4 py-2 rounded-md hover:bg-red-600 transition"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/loginuser"
                className="hidden sm:block text-white font-medium bg-blue-600 px-4 py-2 rounded-md hover:bg-blue-700 transition"
              >
                Login
              </Link>
              <Link
                to="/signup"
                className="hidden sm:block whitespace-nowrap text-white font-medium bg-green-500 px-4 py-2 rounded-md hover:bg-green-600 transition"
              >
                Sign Up
              </Link>
            </>
          )}

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 hover:bg-gray-100 rounded-lg"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Search Bar */}
      {showMobileSearch && (
        <div className="lg:hidden bg-white border-t px-4 py-3 relative" ref={mobileSearchRef}>
          <form onSubmit={handleSearch}>
            <div className="relative">
              <input
                type="text"
                placeholder="Search services..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => searchQuery.trim().length >= 2 && setShowDropdown(true)}
                autoFocus
                className="w-full pl-10 pr-20 py-2.5 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowMobileSearch(false);
                    setSearchQuery("");
                    setShowDropdown(false);
                  }}
                  className="px-2 py-1 text-gray-500 text-sm hover:text-gray-700"
                >
                  Cancel
                </button>
              </div>
            </div>
          </form>

          {/* Mobile Search Results Dropdown */}
          {showDropdown && searchQuery.trim().length >= 2 && (
            <SearchDropdown isMobile={true} />
          )}
        </div>
      )}

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-t">
          <div className="px-4 py-3 space-y-3">
            {/* Mobile Menu Search */}
            <div className="relative mb-3">
              <form onSubmit={handleSearch}>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search services..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onFocus={() => searchQuery.trim().length >= 2 && setShowDropdown(true)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                </div>
              </form>

              {/* Mobile Menu Search Dropdown */}
              {showDropdown && searchQuery.trim().length >= 2 && (
                <SearchDropdown isMobile={true} />
              )}
            </div>

            <Link
              to="/"
              className="block px-3 py-2 rounded-lg hover:bg-gray-100"
              onClick={() => setMobileMenuOpen(false)}
            >
              Home
            </Link>
            <Link
              to="/instant-services"
              className="block px-3 py-2 rounded-lg hover:bg-gray-100"
              onClick={() => setMobileMenuOpen(false)}
            >
              Instant Services
            </Link>
            <Link
              to="/permanent-services"
              className="block px-3 py-2 rounded-lg hover:bg-gray-100"
              onClick={() => setMobileMenuOpen(false)}
            >
              Permanent Services
            </Link>
            <Link
              to="/workseeker"
              className="block px-3 py-2 rounded-lg hover:bg-green-50 text-green-700 font-medium"
              onClick={() => setMobileMenuOpen(false)}
            >
              Become a Service Provider
            </Link>
            {isAdmin && (
              <Link
                to="/admin"
                className="block px-3 py-2 rounded-lg hover:bg-gray-100 text-purple-600"
                onClick={() => setMobileMenuOpen(false)}
              >
                Admin Panel
              </Link>
            )}
            {isWorkSeeker && (
              <Link
                to="/workseeker/dashboard"
                className="block px-3 py-2 rounded-lg hover:bg-green-50 text-green-600 font-medium"
                onClick={() => setMobileMenuOpen(false)}
              >
                <span className="flex items-center gap-2">
                  <Briefcase className="w-4 h-4" />
                  My Jobs Dashboard
                </span>
              </Link>
            )}
            <hr />
            {isAuthenticated ? (
              <>
                <Link
                  to={getDashboardLink()}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-semibold ${isWorkSeeker ? 'bg-green-600' : isAdmin ? 'bg-purple-600' : 'bg-blue-600'}`}>
                    {user?.name?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <div>
                    <span className="font-medium block">{user?.name}</span>
                    <span className="text-xs text-gray-500">{getDashboardLabel()}</span>
                  </div>
                </Link>
                <button
                  onClick={() => {
                    handleLogout();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 text-red-600 rounded-lg hover:bg-red-50"
                >
                  Logout
                </button>
              </>
            ) : (
              <div className="flex gap-3 px-3">
                <Link
                  to="/loginuser"
                  className="flex-1 text-center bg-blue-600 text-white py-2 rounded-lg"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  className="flex-1 text-center bg-green-500 text-white py-2 rounded-lg"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
