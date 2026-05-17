import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function Navbar() {
  const location = useLocation();
  const { isAuthenticated, logout } = useAuth();

  const handleLogout = () => {
    logout();
  };

  const navLinks = [
    { name: 'Home', path: '/events' },
    { name: 'Dashboard', path: '/dashboard' },
    { name: 'Create Event', path: '/events/create' },
  ];

  return (
    <nav className="bg-white shadow-sm border-b border-gray-100 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center space-x-8">
            <Link to="/events" className="flex items-center">
              <div className="w-8 h-8 flex items-center justify-center bg-[#7C3AED] text-white font-bold rounded-lg mr-2">
                C
              </div>
              <span className="font-bold text-xl tracking-tight text-gray-900">CampusSync</span>
            </Link>

            <div className="hidden md:flex space-x-4">
              {navLinks.map((link) => (
                <Link
                  key={link.name}
                  to={link.path}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    location.pathname.startsWith(link.path) && link.path !== '/events' || 
                    (link.path === '/events' && (location.pathname === '/events' || location.pathname === '/'))
                      ? 'bg-[#EDE9FE] text-[#7C3AED]'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  {link.name}
                </Link>
              ))}
            </div>
          </div>

          <div className="flex items-center">
            {isAuthenticated ? (
              <button
                onClick={handleLogout}
                className="text-sm font-medium text-gray-600 hover:text-gray-900 px-3 py-2"
              >
                Logout
              </button>
            ) : (
              <Link
                to="/login"
                className="text-sm font-medium text-[#7C3AED] hover:bg-[#EDE9FE] px-4 py-2 rounded-md transition-colors"
              >
                Login
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
