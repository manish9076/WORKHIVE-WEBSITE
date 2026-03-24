// src/components/ServiceSection.jsx
import React from "react";
import ServiceCard from "../components/ServiceCard";

export default function ServiceSection({ title, services }) {
  return (
    <section className="my-12 px-8">
      {/* Section Header */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-semibold text-gray-900">{title}</h2>
        <button className="text-blue-600 text-sm font-medium hover:underline">
          See all
        </button>uu
      </div>

      {/* Scrollable Card Row */}
      <div className="flex space-x-6 overflow-x-auto pb-4 scrollbar-hide">
        {services.map((item, index) => (
          <div key={index} className="flex-shrink-0 w-64">
            <ServiceCard
              title={item.title}
              description={item.description}
              imgSrc={item.image}
              price={item.price}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
