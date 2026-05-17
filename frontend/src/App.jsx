import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

// Import Layout
import Navbar from './components/layout/Navbar';
import ProtectedRoute from './components/layout/ProtectedRoute';

// Import Pages
import EventsPage from './pages/EventsPage';
import EventDetailPage from './pages/EventDetailPage';
import LoginPage from './pages/auth/LoginPage';
import SignupPage from './pages/auth/SignupPage';

// Import User Pages
import DashboardPage from './pages/user/DashboardPage';

// Import Event Actions Pages
import CreateEventPage from './pages/events/CreateEventPage';
import EditEventPage from './pages/events/EditEventPage';

export default function App() {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
      <Navbar />
      <div className="pb-10">
        <Routes>
          <Route path="/" element={<Navigate to="/events" replace />} />
          
          {/* Auth Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          
          {/* Dashboard Routes */}
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          } />
          
          {/* Event Routes */}
          <Route path="/events" element={<EventsPage />} />
          <Route path="/events/create" element={
            <ProtectedRoute>
              <CreateEventPage />
            </ProtectedRoute>
          } />
          <Route path="/events/:id" element={<EventDetailPage />} />
          <Route path="/events/edit/:id" element={
            <ProtectedRoute>
              <EditEventPage />
            </ProtectedRoute>
          } />
          
          {/* Catch-all */}
          <Route path="*" element={
            <div className="max-w-4xl mx-auto py-20 px-4 text-center">
              <h1 className="text-6xl font-bold text-[#7C3AED] mb-4">404</h1>
              <h2 className="text-2xl font-semibold mb-6">Page Not Found</h2>
              <p className="text-gray-500 mb-8">We couldn't find the page you were looking for.</p>
              <a href="/events" className="bg-[#7C3AED] text-white px-6 py-3 rounded-md hover:bg-[#6D28D9] font-medium transition-colors">Return to Home</a>
            </div>
          } />
        </Routes>
      </div>
    </div>
  );
}
