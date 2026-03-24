// src/pages/Home.jsx
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Hero from "../components/Hero";
import Footer from "./Footers";
import {
  Wrench,
  Zap,
  Droplets,
  Sparkles,
  Users,
  ChefHat,
  ArrowRight,
  Star
} from "lucide-react";

const API_BASE = import.meta.env.VITE_SERVER_ROUTE || "http://localhost:8800/";

// Icon mapping
const iconMap = {
  Wrench: Wrench,
  Zap: Zap,
  Droplets: Droplets,
  Sparkles: Sparkles,
  Users: Users,
  ChefHat: ChefHat,
};

export default function Home() {
  const [categories, setCategories] = useState([]);
  const [featuredServices, setFeaturedServices] = useState([]);
  const [instantServices, setInstantServices] = useState([]);
  const [permanentServices, setPermanentServices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // Fetch categories
      const catRes = await fetch(`${API_BASE}api/categories`);
      const catData = await catRes.json();
      setCategories(catData);

      // Fetch featured services
      const featuredRes = await fetch(`${API_BASE}api/services?featured=true&limit=4`);
      const featuredData = await featuredRes.json();
      setFeaturedServices(featuredData.services || []);

      // Fetch instant services
      const instantRes = await fetch(`${API_BASE}api/services?serviceType=instant&limit=6`);
      const instantData = await instantRes.json();
      setInstantServices(instantData.services || []);

      // Fetch permanent services
      const permRes = await fetch(`${API_BASE}api/services?serviceType=permanent&limit=4`);
      const permData = await permRes.json();
      setPermanentServices(permData.services || []);
    } catch (err) {
      console.error("Failed to fetch data:", err);
    } finally {
      setLoading(false);
    }
  };

  const instantCategories = categories.filter(c => c.serviceType === "instant");
  const permanentCategories = categories.filter(c => c.serviceType === "permanent");

  return (
    <div className="bg-gray-50 min-h-screen pt-16 flex flex-col">
      {/* Hero Section */}
      <Hero />

      {/* Main Content */}
      <div className="flex-grow">
        {/* Categories Section */}
        <section className="py-12 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-10">
              <h2 className="text-3xl font-bold text-gray-800">What are you looking for?</h2>
              <p className="text-gray-600 mt-2">Browse services by category</p>
            </div>

            {/* Instant Service Categories */}
            <div className="mb-10">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-gray-800">Instant Services</h3>
                <Link to="/instant-services" className="text-blue-600 hover:text-blue-700 flex items-center gap-1 text-sm font-medium">
                  View All <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {instantCategories.map((cat) => {
                  const IconComponent = iconMap[cat.icon] || Wrench;
                  return (
                    <Link
                      key={cat._id}
                      to={`/instant-services?category=${cat._id}`}
                      className="bg-blue-50 hover:bg-blue-100 rounded-xl p-4 text-center transition group"
                    >
                      <div className="w-14 h-14 mx-auto bg-blue-100 group-hover:bg-blue-200 rounded-full flex items-center justify-center mb-3">
                        <IconComponent className="w-7 h-7 text-blue-600" />
                      </div>
                      <p className="font-medium text-gray-800 text-sm">{cat.name}</p>
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Permanent Service Categories */}
            <div>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-gray-800">Permanent Services</h3>
                <Link to="/permanent-services" className="text-green-600 hover:text-green-700 flex items-center gap-1 text-sm font-medium">
                  View All <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {permanentCategories.map((cat) => {
                  const IconComponent = iconMap[cat.icon] || Users;
                  return (
                    <Link
                      key={cat._id}
                      to={`/permanent-services?category=${cat._id}`}
                      className="bg-green-50 hover:bg-green-100 rounded-xl p-4 text-center transition group"
                    >
                      <div className="w-14 h-14 mx-auto bg-green-100 group-hover:bg-green-200 rounded-full flex items-center justify-center mb-3">
                        <IconComponent className="w-7 h-7 text-green-600" />
                      </div>
                      <p className="font-medium text-gray-800 text-sm">{cat.name}</p>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Featured Services */}
        {featuredServices.length > 0 && (
          <section className="py-12 bg-gray-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-2xl font-bold text-gray-800">Featured Services</h2>
                  <p className="text-gray-600 mt-1">Most popular services this week</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {featuredServices.map((service) => (
                  <Link
                    key={service._id}
                    to={`/service/${service._id}`}
                    className="bg-white rounded-xl shadow hover:shadow-lg transition overflow-hidden group"
                  >
                    {service.image ? (
                      <img
                        src={service.image}
                        alt={service.title}
                        className="w-full h-40 object-cover group-hover:scale-105 transition"
                      />
                    ) : (
                      <div className="w-full h-40 bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center">
                        <Wrench className="w-12 h-12 text-blue-400" />
                      </div>
                    )}
                    <div className="p-4">
                      <div className="flex items-center gap-1 text-yellow-500 mb-2">
                        <Star className="w-4 h-4 fill-current" />
                        <span className="text-sm font-medium">{service.rating?.toFixed(1) || "4.5"}</span>
                        <span className="text-gray-400 text-xs">({service.reviewCount || 0})</span>
                      </div>
                      <h3 className="font-semibold text-gray-800 mb-1">{service.title}</h3>
                      <p className="text-sm text-gray-500 mb-2">{service.category?.name}</p>
                      <p className="text-blue-600 font-bold">Starting ₹{service.basePrice}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Instant Services Showcase */}
        <section className="py-12 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-2xl font-bold text-gray-800">Repair & Maintenance</h2>
                <p className="text-gray-600 mt-1">Get instant help with home services</p>
              </div>
              <Link to="/instant-services" className="text-blue-600 hover:text-blue-700 flex items-center gap-1 font-medium">
                See All <ArrowRight className="w-5 h-5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {instantServices.map((service) => (
                <Link
                  key={service._id}
                  to={`/service/${service._id}`}
                  className="flex gap-4 p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition"
                >
                  {service.image ? (
                    <img
                      src={service.image}
                      alt={service.title}
                      className="w-20 h-20 object-cover rounded-lg"
                    />
                  ) : (
                    <div className="w-20 h-20 bg-blue-100 rounded-lg flex items-center justify-center">
                      <Wrench className="w-8 h-8 text-blue-400" />
                    </div>
                  )}
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-800">{service.title}</h3>
                    <p className="text-sm text-gray-500 mb-2">{service.category?.name}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-blue-600 font-bold">₹{service.basePrice}</span>
                      <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                        {service.subServices?.length || 0} options
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Permanent Services Section */}
        {permanentServices.length > 0 && (
          <section className="py-12 bg-gradient-to-br from-green-50 to-emerald-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-2xl font-bold text-gray-800">Hire Professionals</h2>
                  <p className="text-gray-600 mt-1">Long-term help for your home</p>
                </div>
                <Link to="/permanent-services" className="text-green-600 hover:text-green-700 flex items-center gap-1 font-medium">
                  See All <ArrowRight className="w-5 h-5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {permanentServices.map((service) => (
                  <Link
                    key={service._id}
                    to={`/service/${service._id}`}
                    className="bg-white rounded-xl shadow p-5 hover:shadow-lg transition"
                  >
                    <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-4">
                      <Users className="w-6 h-6 text-green-600" />
                    </div>
                    <h3 className="font-semibold text-gray-800 mb-2">{service.title}</h3>
                    <p className="text-sm text-gray-500 mb-3 line-clamp-2">{service.description}</p>
                    {service.permanentDetails?.salaryPerMonth && (
                      <p className="text-green-600 font-bold">
                        ₹{service.permanentDetails.salaryPerMonth}/month
                      </p>
                    )}
                    {!service.permanentDetails?.salaryPerMonth && (
                      <p className="text-green-600 font-bold">Starting ₹{service.basePrice}</p>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* CTA Section */}
        <section className="py-16 bg-blue-600">
          <div className="max-w-4xl mx-auto px-4 text-center">
            <h2 className="text-3xl font-bold text-white mb-4">
              Ready to get started?
            </h2>
            <p className="text-blue-100 mb-8 text-lg">
              Book professional services at your doorstep with just a few clicks.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to="/instant-services"
                className="bg-white text-blue-600 px-8 py-3 rounded-lg font-semibold hover:bg-blue-50 transition"
              >
                Browse Services
              </Link>
              <Link
                to="/applypage"
                className="border-2 border-white text-white px-8 py-3 rounded-lg font-semibold hover:bg-blue-700 transition"
              >
                Become a Partner
              </Link>
            </div>
          </div>
        </section>
      </div>

      {/* Footer */}
      <Footer />
    </div>
  );
}
