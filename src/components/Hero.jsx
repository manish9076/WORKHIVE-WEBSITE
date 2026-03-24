
import React from "react";

export default function Hero() {
  const handleSubmitbutton = ()=>{
    window.location.href = "./exploreservice";
  }
  return (
    <section className="bg-gradient-to-r from-indigo-500 to-blue-600 text-white py-20">
      <div className="max-w-4xl mx-auto text-center px-6">
        <h1 className="text-5xl font-bold mb-6">
          On-Demand & Long-Term Home Services
        </h1>
        <p className="text-xl mb-8">
          Get expert services at your doorstep — instantly or on subscription.
        </p>
        <button onClick={handleSubmitbutton} className="bg-white text-blue-600 px-6 py-3 rounded-lg font-semibold hover:bg-gray-100 transition duration-200">
          Explore Services
        </button>
        
      </div>
      
    </section>
  );
}
