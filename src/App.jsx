import { BrowserRouter as Router, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import AdminLogin from './pages/auth/AdminLogin';
import Login from './pages/auth/Login';
import Signup from './pages/auth/Signup';
import ComplaintDetail from './pages/complaints/ComplaintDetail';
import CreateComplaint from './pages/complaints/CreateComplaint';
import AdminDashboard from './pages/dashboards/AdminDashboard';
import CitizenDashboard from './pages/dashboards/CitizenDashboard';
import DeptDashboard from './pages/dashboards/DeptDashboard';
import Home from './pages/public/Home';
import PhotoCredits from './pages/public/PhotoCredits';
import Report from './pages/public/Report';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [pathname]);
  return null;
}

export default function App() {
  return (
    <Router>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/reports/:id" element={<Report />} />
        <Route path="/photo-credits" element={<PhotoCredits />} />

        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/admin" element={<AdminLogin />} />

        <Route path="/citizen" element={<CitizenDashboard />} />
        <Route path="/complaints/new" element={<CreateComplaint />} />
        <Route path="/complaints/:id" element={<ComplaintDetail />} />
        <Route path="/dept" element={<DeptDashboard />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}
