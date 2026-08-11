import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

// Auth Pages
import Login from './pages/auth/Login';
import AdminLogin from './pages/auth/AdminLogin';
import Signup from './pages/auth/Signup';

// Application Pages
import CitizenDashboard from './pages/dashboards/CitizenDashboard';
import CreateComplaint from './pages/complaints/CreateComplaint';
import DeptDashboard from './pages/dashboards/DeptDashboard';
import AdminDashboard from './pages/dashboards/AdminDashboard';

export default function App() {
  return (
    <Router>
      <div className="min-h-screen bg-slate-50 font-sans text-slate-800">
        <Routes>
          {/* Public Auth Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          
          {/* Admin Auth Route */}
          <Route path="/admin" element={<AdminLogin />} />
          
          {/* Citizen Routes */}
          <Route path="/citizen" element={<CitizenDashboard />} />
          <Route path="/complaints/new" element={<CreateComplaint />} />
          
          {/* Staff Routes */}
          <Route path="/dept" element={<DeptDashboard />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />

          {/* Default Route */}
          <Route path="/" element={<Login />} />
        </Routes>
      </div>
    </Router>
  );
}