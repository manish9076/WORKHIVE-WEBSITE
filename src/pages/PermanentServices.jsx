// src/pages/PermanentServices.jsx

import React, { useEffect, useState } from "react";
import { ChefHat, Car, Home, Shield, ChevronRight, Users } from "lucide-react";
import ServiceDetailPopup from "../components/ServiceDetailPopup";

const API_BASE = import.meta.env.VITE_SERVER_ROUTE || "http://localhost:8800/";

// Icon mapping for categories
const iconMap = {
  ChefHat: ChefHat,
  Car: Car,
  Home: Home,
  Shield: Shield,
  Users: Users,
};

export default function PermanentServices() {
  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedServiceId, setSelectedServiceId] = useState(null);

  // Fetch categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await fetch(`${API_BASE}api/categories?serviceType=permanent`);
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
        let url = `${API_BASE}api/services?serviceType=permanent`;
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

  const getIcon = (iconName) => {
    const IconComponent = iconMap[iconName];
    return IconComponent ? <IconComponent className="w-6 h-6" /> : <Users className="w-6 h-6" />;
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-20">
      {/* Header */}
      <div className="bg-gradient-to-r from-green-600 to-green-800 text-white py-12">
        <div className="max-w-6xl mx-auto px-6">
          <h1 className="text-4xl font-bold mb-4">Permanent Services</h1>
          <p className="text-green-100 text-lg">
            Hire trusted professionals for long-term household needs. Verified and reliable staff.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Category Filter */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-700 mb-4">Browse by Category</h2>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`px-4 py-2 rounded-full font-medium transition ${!selectedCategory
                ? "bg-green-600 text-white"
                : "bg-white text-gray-700 border border-gray-300 hover:border-green-500"
                }`}
            >
              All Staff
            </button>
            {categories.map((cat) => (
              <button
                key={cat._id}
                onClick={() => setSelectedCategory(cat._id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full font-medium transition ${selectedCategory === cat._id
                  ? "bg-green-600 text-white"
                  : "bg-white text-gray-700 border border-gray-300 hover:border-green-500"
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
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-green-500"></div>
          </div>
        ) : services.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-gray-500 text-lg">No services found in this category.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map((service) => (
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
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-green-100 to-green-200">
                      {getIcon(service.category?.icon)}
                    </div>
                  )}
                  {service.isFeatured && (
                    <span className="absolute top-3 left-3 bg-yellow-500 text-white text-xs font-bold px-2 py-1 rounded">
                      POPULAR
                    </span>
                  )}
                </div>

                {/* Service Info */}
                <div className="p-5">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs text-green-600 font-medium bg-green-50 px-2 py-1 rounded">
                      {service.category?.name || "Staff"}
                    </span>
                  </div>

                  <h3 className="text-lg font-semibold text-gray-800 mb-2 group-hover:text-green-600 transition">
                    {service.title}
                  </h3>

                  <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                    {service.description}
                  </p>

                  {/* Permanent service details */}
                  {service.permanentDetails && (
                    <div className="mb-4 space-y-1">
                      {service.permanentDetails.workingHoursPerDay && (
                        <p className="text-xs text-gray-500">
                          🕐 {service.permanentDetails.workingHoursPerDay} hours/day
                        </p>
                      )}
                      {service.permanentDetails.experienceRequired && (
                        <p className="text-xs text-gray-500">
                          📋 Experience: {service.permanentDetails.experienceRequired}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Hiring options preview */}
                  {service.subServices && service.subServices.length > 0 && (
                    <div className="mb-4">
                      <p className="text-xs text-gray-500 mb-2">
                        {service.subServices.length} hiring options:
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {service.subServices.slice(0, 2).map((sub, idx) => (
                          <span
                            key={idx}
                            className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded"
                          >
                            {sub.name}
                          </span>
                        ))}
                        {service.subServices.length > 2 && (
                          <span className="text-xs text-green-600">
                            +{service.subServices.length - 2} more
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Salary & CTA */}
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm text-gray-500">Starting from</span>
                      <p className="text-xl font-bold text-green-600">
                        ₹{service.basePrice}
                        <span className="text-sm font-normal text-gray-500">/month</span>
                      </p>
                    </div>
                    <span className="flex items-center text-green-600 font-medium text-sm group-hover:translate-x-1 transition-transform">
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
