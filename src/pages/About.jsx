import React from "react";

export default function About() {
  return (
    <div className="bg-gray-100 min-h-screen pt-20 p-6 md:p-12">

      {/* Main Container */}
      <div className="bg-white shadow-lg rounded-xl p-8 md:p-12 max-w-5xl mx-auto">

        {/* Title */}
        <h1 className="text-3xl md:text-4xl font-bold text-center mb-6">
          About Urban Company
        </h1>

        {/* Intro Paragraph */}
        <p className="italic text-lg mb-4 text-gray-700 text-center">
          Deliver Home Services And Solutions Like Never Experienced Before
        </p>

        <p className="text-gray-600 text-center max-w-3xl mx-auto leading-relaxed mb-8">
          Urban Company is a technology-driven platform that connects you with trusted
          professionals for all your home and beauty needs — from cleaning and repairs to
          salon and spa services.
          <br />
          <br />
          We’re simplifying urban living by ensuring reliable, high-quality and transparent
          services, every single time.
        </p>

        {/* Section Title */}
        <h2 className="text-2xl md:text-3xl font-semibold text-center mt-10 mb-6">
          India Consumer Services
        </h2>

        {/* Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

          {/* Card 1 */}
          <div className="bg-gray-100 rounded-lg p-5 shadow">
            <h3 className="text-xl font-semibold mb-3">India Consumer Services</h3>

            <ul className="text-gray-700 space-y-2">
              <li>
                <strong>• Beauty & Wellness</strong>
                <p className="text-sm italic">
                  Professional beauty, grooming, and wellness services delivered at your doorstep.
                </p>
              </li>

              <li>
                <strong>• Home Repairs & Installation</strong>
                <p className="text-sm italic">
                  Expert repair, installation, and maintenance for appliances, electricals,
                  plumbing, and more.
                </p>
              </li>

              <li>
                <strong>• Cleaning & Pest Control</strong>
                <p className="text-sm italic">Healthy homes, happier families</p>
              </li>

              <li>
                <strong>• Insta Help</strong>
                <p className="text-sm italic">On-demand assistance</p>
              </li>
            </ul>
          </div>

          {/* Card 2 */}
          <div className="bg-gray-100 rounded-lg p-5 shadow">
            <h3 className="text-xl font-semibold mb-3">Native</h3>

            <p className="text-gray-700 leading-relaxed">
              Our in-house brand offers smart, reliable home solutions — from water purifiers
              to electronic door locks — designed to make everyday living safer and simpler.
            </p>

            <p className="italic text-sm text-gray-600 mt-3">
              Smarter living, built on trust and innovation.
            </p>
          </div>

          {/* Card 3 */}
          <div className="bg-gray-100 rounded-lg p-5 shadow">
            <h3 className="text-xl font-semibold mb-3">International Business</h3>

            <p className="text-gray-700 leading-relaxed">
              Expanding across global cities with the same mission — to make every home a
              better place to live and every professional proud of their craft.
            </p>
          </div>

        </div>

        {/* Team Members Section */}
        <h2 className="text-2xl md:text-3xl font-semibold text-center mt-16 mb-8">
          Leadership Team
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

          {/* Member 1 */}
          <div className="bg-gray-100 shadow rounded-xl p-6 text-center">
            <img
              src="/mnt/data/72a60fdb-f48f-4465-ab10-0e6a2dc0ad2e.png"
              alt="Manish Yadav"
              className="w-28 h-28 rounded-full object-cover mx-auto mb-4"
            />

            <h3 className="text-xl font-semibold">Manish Yadav</h3>
            <p className="text-gray-600">Vice President</p>

            <div className="flex justify-center gap-4 mt-3">
              <a href="#" className="text-blue-700 text-2xl">
                <i className="fab fa-linkedin"></i>
              </a>
              <a href="#" className="text-blue-400 text-2xl">
                <i className="fab fa-twitter"></i>
              </a>
            </div>
          </div>

          {/* Member 2 */}
          <div className="bg-gray-100 shadow rounded-xl p-6 text-center">
            <img
              src="/mnt/data/72a60fdb-f48f-4465-ab10-0e6a2dc0ad2e.png"
              alt="Sonali Singh"
              className="w-28 h-28 rounded-full object-cover mx-auto mb-4"
            />

            <h3 className="text-xl font-semibold">Ayaan Ahmed</h3>
            <p className="text-gray-600">Company Secretary and Compliance Officer</p>

            <div className="flex justify-center gap-4 mt-3">
              <a href="#" className="text-blue-700 text-2xl">
                <i className="fab fa-linkedin"></i>
              </a>
            </div>

            <h3 className="text-xl font-semibold">Rabindra</h3>
            <p className="text-gray-600">Company Secretary and Compliance Officer</p>

            <div className="flex justify-center gap-4 mt-3">
              <a href="#" className="text-blue-700 text-2xl">
                <i className="fab fa-linkedin"></i>
              </a>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
