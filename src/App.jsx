// src/App.jsx

import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import About from "./pages/About";
import InstantServices from "./pages/InstantServices";
import PermanentServices from "./pages/PermanentServices";
import LoginUser from "./pages/LoginUser";
import Footers from "./pages/Footers";
import Exploreservices from "./pages/Exploreservices";
import Applypag from "./pages/Applypage";
import Cart from "./pages/Cart";
import Signup from "./pages/Signup";
import WorkSeeker from "./pages/WorkSeeker";
import WorkSeekerDashboard from "./pages/WorkSeekerDashboard";
import ServiceDetail from "./pages/ServiceDetail";
import UserDashboard from "./pages/UserDashboard";
import PaymentStatus from "./pages/PaymentStatus";
import AgentRegister from "./pages/AgentRegister";
import { ProtectedRoute, AdminRoute, GuestRoute, WorkSeekerRoute, AgentRoute } from "./components/ProtectedRoute";

// Agent pages
import AgentDashboard from "./pages/agent/AgentDashboard";
import NewRequirement from "./pages/agent/NewRequirement";
import RequirementDetail from "./pages/agent/RequirementDetail";
import EditRequirement from "./pages/agent/EditRequirement";

// Admin pages
import {
  AdminLayout,
  AdminDashboard,
  AdminServices,
  AdminAddService,
  AdminCategories,
  AdminOrders,
  AdminUsers,
  AdminWorkSeekers,
  AdminPayments,
  AdminAgents,
  AdminRequirements
} from "./pages/admin";

function App() {
  return (
    <Router>
      <Toaster position="top-center" />
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/loginuser" element={<GuestRoute><LoginUser /></GuestRoute>} />
        <Route path="/signup" element={<GuestRoute><Signup /></GuestRoute>} />
        <Route path="/about" element={<About />} />
        <Route path="/instant-services" element={<InstantServices />} />
        <Route path="/permanent-services" element={<PermanentServices />} />
        {/* Keep old routes for backwards compatibility */}
        <Route path="/instant" element={<InstantServices />} />
        <Route path="/permanent" element={<PermanentServices />} />
        <Route path="/service/:id" element={<ServiceDetail />} />

        {/* Admin Routes */}
        <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
          <Route index element={<AdminDashboard />} />
          <Route path="services" element={<AdminServices />} />
          <Route path="add-service" element={<AdminAddService />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="requirements" element={<AdminRequirements />} />
          <Route path="payments" element={<AdminPayments />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="agents" element={<AdminAgents />} />
          <Route path="workseekers" element={<AdminWorkSeekers />} />
        </Route>

        <Route path="/dashboard" element={<ProtectedRoute><UserDashboard /></ProtectedRoute>} />
        <Route path="/my-orders" element={<ProtectedRoute><UserDashboard /></ProtectedRoute>} />
        <Route path="/exploreservice" element={<Exploreservices />} />
        <Route path="/applypage" element={<Applypag />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/payment-status" element={<ProtectedRoute><PaymentStatus /></ProtectedRoute>} />

        {/* Agent Routes */}
        <Route path="/agent/register" element={<GuestRoute><AgentRegister /></GuestRoute>} />
        <Route path="/agent/dashboard" element={<AgentRoute><AgentDashboard /></AgentRoute>} />
        <Route path="/agent/new-requirement" element={<AgentRoute><NewRequirement /></AgentRoute>} />
        <Route path="/agent/requirement/:id" element={<AgentRoute><RequirementDetail /></AgentRoute>} />
        <Route path="/agent/requirement/:id/edit" element={<AgentRoute><EditRequirement /></AgentRoute>} />

        {/* Work Seeker Routes */}
        <Route path="/workseeker" element={<WorkSeeker />} />
        <Route path="/workseeker/login" element={<Navigate to="/loginuser" replace />} />
        <Route path="/workseeker/dashboard" element={<WorkSeekerRoute><WorkSeekerDashboard /></WorkSeekerRoute>} />
      </Routes>
    </Router>
  );
}

export default App;
