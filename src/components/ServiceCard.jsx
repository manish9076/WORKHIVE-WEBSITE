// src/components/ServiceCard.jsx
import React from "react";

export default function ServiceCard({ title, description, imgSrc, price }) {
  const cartButton=()=>{
    window.location.href="./cart";
  }
  return (
    <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-2xl transition-shadow duration-300">
      <img
        src={imgSrc}
        alt={title}
        className="w-full h-48 object-cover"
      />
      <div className="p-6">
        <h3 className="text-xl font-semibold text-gray-800 mb-2">{title}</h3>
        <p className="text-gray-600 mb-4">{description}</p>

        {/*  Price Tag */}
        <p className="inline-block bg-green-100 text-green-700 font-semibold px-4 py-1 rounded-full mb-4">
          {price}
        </p>

        <div>
          <button onClick={cartButton} className="cursor-pointer bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition duration-200">
            Book Now
          </button>
        </div>
      </div>
    </div>
  );
}
