import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchDashboardEvents } from '../../api';

// Shared styles for event types from EventsPage
const THEMES = {
  Seminar: { bg: 'bg-[#FFF7ED]', iconBg: 'bg-[#FCA5A1]', progress: 'bg-[#F97316]' },
  Workshop: { bg: 'bg-[#EFF6FF]', iconBg: 'bg-[#93C5FD]', progress: 'bg-[#3B82F6]' },
  Hackathon: { bg: 'bg-[#FDF2F8]', iconBg: 'bg-[#F9A8D4]', progress: 'bg-[#EC4899]' },
  Other: { bg: 'bg-gray-50', iconBg: 'bg-gray-300', progress: 'bg-gray-500' }
};

export default function DashboardPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const response = await fetchDashboardEvents();
        // Extract event data from registrations list
        const registeredEvents = response.data.map(r => r.event).filter(e => e !== null);
        setEvents(registeredEvents);
      } catch (err) {
        console.error("Error fetching dashboard events", err);
        setError("Failed to load registered events");
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, []);

  return (
    <div className="bg-white rounded-[16px] p-6 shadow-sm mx-auto max-w-6xl mt-8">
      <h2 className="text-[22px] font-bold text-[#111827] mb-6">Your Registered Events</h2>
      
      {error && <div className="text-red-500 mb-4 bg-red-50 p-3 rounded-md">{error}</div>}

      {loading ? (
        <div className="animate-pulse grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1,2,3].map(i => (
            <div key={i} className="h-[180px] bg-gray-200 rounded-[16px]" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="text-center bg-gray-50 rounded-[16px] py-16 flex flex-col items-center justify-center">
          <div className="w-16 h-16 bg-gray-200 text-gray-400 rounded-full flex items-center justify-center mb-4">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
          </div>
          <p className="text-gray-500 text-lg font-medium">No registered events yet</p>
          <button 
            onClick={() => navigate('/events')}
            className="mt-4 text-[#7C3AED] hover:underline font-medium"
          >
            Browse Events
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {events.map(event => (
            <RegisteredEventCard key={event._id} event={event} navigate={navigate} />
          ))}
        </div>
      )}
    </div>
  );
}

function RegisteredEventCard({ event, navigate }) {
  const theme = THEMES[event.type] || THEMES.Other;
  
  return (
    <div 
      onClick={() => navigate(`/events/${event._id}`)}
      className={`p-4 rounded-[16px] shadow-sm cursor-pointer hover:shadow-md transition-shadow ${theme.bg}`}
    >
      <div className="flex items-center mb-4">
        <div className={`w-10 h-10 rounded-[8px] flex items-center justify-center ${theme.iconBg} text-white font-bold mr-3`}>
           {event.type?.charAt(0) || 'E'}
        </div>
        <div>
          <h3 className="text-[16px] font-bold text-[#111827] truncate">{event.title || event.name}</h3>
          <p className="text-sm text-gray-500">{event.date ? new Date(event.date).toLocaleDateString() : 'TBD'}</p>
        </div>
      </div>

      <div className="bg-white/60 p-3 rounded-lg text-sm text-gray-700 flex items-center">
         <svg className="w-4 h-4 mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
         {event.venue || event.location || 'Virtual / TBD'}
      </div>
    </div>
  );
}
