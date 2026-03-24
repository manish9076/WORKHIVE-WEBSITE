// src/pages/InstantServices.jsx

import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Wrench, Zap, Droplets, Sparkles, Hammer, Bug, ChevronRight, Search, X } from "lucide-react";
import ServiceDetailPopup from "../components/ServiceDetailPopup";

const API_BASE = import.meta.env.VITE_SERVER_ROUTE || "http://localhost:8800/";

// Icon mapping for categories
const iconMap = {
  Wrench: Wrench,
  Zap: Zap,
  Droplets: Droplets,
  Sparkles: Sparkles,
  Hammer: Hammer,
  Bug: Bug,
};

export default function InstantServices() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [filteredServices, setFilteredServices] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedServiceId, setSelectedServiceId] = useState(null);
  const [searchQuery, setSearchQuery] = useState(searchParams.get("search") || "");

  // Fetch categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await fetch(`${API_BASE}api/categories?serviceType=instant`);
        const data = await res.json();
        setCategories(data);
      } catch (err) {
        console.error("Error fetching categories:", err);
      }
    };
    fetchCategories();
  }, []);

  // Fetch services
  useEffect(() => {
    const fetchServices = async () => {
      setLoading(true);
      try {
        let url = `${API_BASE}api/services?serviceType=instant`;
        if (selectedCategory) {
          url += `&category=${selectedCategory}`;
        }
        const res = await fetch(url);
        const data = await res.json();
        setServices(data.services || []);
      } catch (err) {
        console.error("Error fetching services:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchServices();
  }, [selectedCategory]);

  // Filter services based on search query
  useEffect(() => {
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      const filtered = services.filter(service =>
        service.title?.toLowerCase().includes(query) ||
        service.description?.toLowerCase().includes(query) ||
        service.category?.name?.toLowerCase().includes(query) ||
        service.subServices?.some(sub =>
          sub.name?.toLowerCase().includes(query) ||
          sub.description?.toLowerCase().includes(query)
        )
      );
      setFilteredServices(filtered);
    } else {
      setFilteredServices(services);
    }
  }, [searchQuery, services]);

  // Update search from URL params
  useEffect(() => {
    const urlSearch = searchParams.get("search");
    if (urlSearch) {
      setSearchQuery(urlSearch);
    }
  }, [searchParams]);

  const clearSearch = () => {
    setSearchQuery("");
    setSearchParams({});
  };

  const getIcon = (iconName) => {
    const IconComponent = iconMap[iconName];
    return IconComponent ? <IconComponent className="w-6 h-6" /> : <Wrench className="w-6 h-6" />;
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-20">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white py-12">
        <div className="max-w-6xl mx-auto px-6">
          <h1 className="text-4xl font-bold mb-4">Instant Services</h1>
          <p className="text-blue-100 text-lg mb-6">
            Book professional services at your doorstep. Quick, reliable, and affordable.
          </p>

          {/* Search Bar in Header */}
          <div className="max-w-xl">
            <div className="relative">
              <input
                type="text"
                placeholder="Search for services..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (e.target.value) {
                    setSearchParams({ search: e.target.value });
                  } else {
                    setSearchParams({});
                  }
                }}
                className="w-full pl-12 pr-10 py-3 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-300"
              />
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              {searchQuery && (
                <button
                  onClick={clearSearch}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Search Results Info */}
        {searchQuery && (
          <div className="mb-6 flex items-center justify-between bg-blue-50 px-4 py-3 rounded-lg">
            <p className="text-blue-800">
              {filteredServices.length} result{filteredServices.length !== 1 ? 's' : ''} for "<span className="font-semibold">{searchQuery}</span>"
            </p>
            <button
              onClick={clearSearch}
              className="text-blue-600 hover:text-blue-800 text-sm font-medium"
            >
              Clear search
            </button>
          </div>
        )}

        {/* Category Filter */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-700 mb-4">Browse by Category</h2>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`px-4 py-2 rounded-full font-medium transition ${!selectedCategory
                ? "bg-blue-600 text-white"
                : "bg-white text-gray-700 border border-gray-300 hover:border-blue-500"
                }`}
            >
              All Services
            </button>
            {categories.map((cat) => (
              <button
                key={cat._id}
                onClick={() => setSelectedCategory(cat._id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full font-medium transition ${selectedCategory === cat._id
                  ? "bg-blue-600 text-white"
                  : "bg-white text-gray-700 border border-gray-300 hover:border-blue-500"
                  }`}
              >
                {getIcon(cat.icon)}
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Services Grid */}
        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
          </div>
        ) : filteredServices.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-gray-500 text-lg">
              {searchQuery ? `No services found matching "${searchQuery}".` : "No services found in this category."}
            </p>
            {searchQuery && (
              <button
                onClick={clearSearch}
                className="mt-4 text-blue-600 hover:text-blue-800 font-medium"
              >
                Clear search and show all
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredServices.map((service) => (
              <div
                onClick={() => setSelectedServiceId(service.slug || service._id)}
                key={service._id}
                className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-xl transition-shadow duration-300 group cursor-pointer"
              >
                {/* Service Image */}
                <div className="relative h-48 bg-gray-200">
                  {service.image ? (
                    <img
                      src={service.image}
                      alt={service.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-100 to-blue-200">
                      {getIcon(service.category?.icon)}
                    </div>
                  )}
                  {service.isFeatured && (
                    <span className="absolute top-3 left-3 bg-yellow-500 text-white text-xs font-bold px-2 py-1 rounded">
                      FEATURED
                    </span>
                  )}
                </div>

                {/* Service Info */}
                <div className="p-5">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs text-blue-600 font-medium bg-blue-50 px-2 py-1 rounded">
                      {service.category?.name || "Service"}
                    </span>
                    {service.rating > 0 && (
                      <span className="text-xs text-gray-500">
                        ⭐ {service.rating.toFixed(1)} ({service.reviewCount})
                      </span>
                    )}
                  </div>

                  <h3 className="text-lg font-semibold text-gray-800 mb-2 group-hover:text-blue-600 transition">
                    {service.title}
                  </h3>

                  <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                    {service.description}
                  </p>

                  {/* Sub-services preview */}
                  {service.subServices && service.subServices.length > 0 && (
                    <div className="mb-4">
                      <p className="text-xs text-gray-500 mb-2">
                        {service.subServices.length} options available:
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {service.subServices.slice(0, 3).map((sub, idx) => (
                          <span
                            key={idx}
                            className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded"
                          >
                            {sub.name}
                          </span>
                        ))}
                        {service.subServices.length > 3 && (
                          <span className="text-xs text-blue-600">
                            +{service.subServices.length - 3} more
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Price & CTA */}
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm text-gray-500">Starting from</span>
                      <p className="text-xl font-bold text-green-600">₹{service.basePrice}</p>
                    </div>
                    <span className="flex items-center text-blue-600 font-medium text-sm group-hover:translate-x-1 transition-transform">
                      View Details <ChevronRight className="w-4 h-4" />
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Service Detail Popup */}
      {selectedServiceId && (
        <ServiceDetailPopup
          serviceId={selectedServiceId}
          onClose={() => setSelectedServiceId(null)}
        />
      )}
    </div>
  );
}
