import React, { useState, useEffect } from 'react';
import { fetchEvents, fetchTrendingEvents, fetchRecommendedEvents } from '../api';
import { useNavigate } from 'react-router-dom';

const THEMES = {
  Seminar: { bg: 'bg-[#FFF7ED]', iconBg: 'bg-[#FDBA74]', accent: 'text-[#F97316]' },
  Workshop: { bg: 'bg-[#EFF6FF]', iconBg: 'bg-[#93C5FD]', accent: 'text-[#3B82F6]' },
  Hackathon: { bg: 'bg-[#FDF2F8]', iconBg: 'bg-[#F9A8D4]', accent: 'text-[#EC4899]' },
  Other: { bg: 'bg-gray-50', iconBg: 'bg-gray-300', accent: 'text-gray-500' }
};

const STATUS_COLORS = {
  Upcoming: 'text-[#F59E0B]',
  Planned: 'text-[#3B82F6]',
  Completed: 'text-[#10B981]'
};

const STATUS_BADGES = {
  Upcoming: 'bg-amber-50 text-amber-600 border-amber-200',
  Planned: 'bg-blue-50 text-blue-600 border-blue-200',
  Completed: 'bg-emerald-50 text-emerald-600 border-emerald-200'
};

// ─────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────
export default function EventsPage() {
  const [events, setEvents] = useState([]);
  const [trending, setTrending] = useState([]);
  const [recommended, setRecommended] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('Active');
  const [typeFilter, setTypeFilter] = useState("");
  const [sortOption, setSortOption] = useState("nearest");
  const navigate = useNavigate();

  const isLoggedIn = !!localStorage.getItem('token');

  // Fetch main events list
  const loadEvents = async () => {
    setLoading(true);
    try {
      const response = await fetchEvents(typeFilter, sortOption);
      setEvents(response.data);
    } catch (err) {
      console.error("Error fetching events", err);
      setError("Failed to load events");
    } finally {
      setLoading(false);
    }
  };

  // Fetch trending + recommended on mount
  useEffect(() => {
    const loadExtras = async () => {
      try {
        const [trendingRes, recommendedRes] = await Promise.allSettled([
          fetchTrendingEvents(),
          isLoggedIn ? fetchRecommendedEvents() : Promise.resolve({ data: [] })
        ]);

        if (trendingRes.status === 'fulfilled') setTrending(trendingRes.value.data);
        if (recommendedRes.status === 'fulfilled') setRecommended(recommendedRes.value.data);
      } catch (err) {
        console.error("Error fetching extras", err);
      }
    };
    loadExtras();
  }, []);

  // Re-fetch events when filters change
  useEffect(() => {
    loadEvents();
  }, [typeFilter, sortOption]);

  const upcomingEvents = events.filter(e => e.status === 'Upcoming').slice(0, 4);
  const tableEvents = events.filter(e => activeTab === 'Active' ? e.status !== 'Completed' : e.status === 'Completed');

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 space-y-8">

      {/* ─── Recommended For You ─── */}
      {isLoggedIn && recommended.length > 0 && (
        <section className="bg-gradient-to-r from-[#7C3AED]/5 to-[#EC4899]/5 rounded-[20px] p-6 border border-purple-100/50">
          <div className="flex items-center gap-2 mb-5">
            <span className="text-lg">✨</span>
            <h2 className="text-[20px] font-bold text-[#111827]">Recommended for You</h2>
          </div>
          <div className="flex overflow-x-auto gap-4 pb-3 scrollbar-thin">
            {recommended.map(event => (
              <EventCard key={event._id} event={event} navigate={navigate} variant="recommended" />
            ))}
          </div>
        </section>
      )}

      {/* ─── Trending Now ─── */}
      {trending.length > 0 && (
        <section className="bg-white rounded-[20px] p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 mb-5">
            <span className="text-lg">🔥</span>
            <h2 className="text-[20px] font-bold text-[#111827]">Trending Now</h2>
          </div>
          <div className="flex overflow-x-auto gap-4 pb-3 scrollbar-thin">
            {trending.map(event => (
              <EventCard key={event._id} event={event} navigate={navigate} variant="trending" />
            ))}
          </div>
        </section>
      )}

      {/* ─── Upcoming Events ─── */}
      <section className="bg-white rounded-[20px] p-6 shadow-sm border border-gray-100">
        <h2 className="text-[20px] font-bold text-[#111827] mb-5">📅 Upcoming Events</h2>
        
        {error && <div className="text-red-500 mb-4 bg-red-50 p-3 rounded-md">{error}</div>}

        {loading && !events.length ? (
          <div className="animate-pulse flex space-x-4 overflow-hidden">
            {[1,2,3,4].map(i => (
              <div key={i} className="min-w-[260px] h-[140px] bg-gray-200 rounded-[16px]" />
            ))}
          </div>
        ) : upcomingEvents.length === 0 ? (
          <div className="text-center text-gray-500 py-8">No upcoming events</div>
        ) : (
          <div className="flex overflow-x-auto gap-4 pb-3 scrollbar-thin">
            {upcomingEvents.map(event => (
              <EventCard key={event._id} event={event} navigate={navigate} />
            ))}
          </div>
        )}
      </section>

      {/* ─── Manage Events ─── */}
      <section className="bg-white rounded-[20px] p-6 shadow-sm border border-gray-100">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-[20px] font-bold text-[#111827]">📊 Manage Events</h3>
          <div className="flex items-center gap-3">
            <select 
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value)}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none cursor-pointer bg-gray-50 hover:bg-white transition-colors"
            >
              <option value="nearest">Nearest Date</option>
              <option value="latest">Latest</option>
              <option value="trending">Trending</option>
              <option value="participants">Most Participants</option>
            </select>
            <select 
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none cursor-pointer bg-gray-50 hover:bg-white transition-colors"
            >
              <option value="">All Types</option>
              <option value="Seminar">Seminar</option>
              <option value="Workshop">Workshop</option>
              <option value="Hackathon">Hackathon</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>

        <div className="flex gap-2 mb-5">
          {['Active', 'Completed'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200 ${
                activeTab === tab 
                  ? 'bg-[#EDE9FE] text-[#7C3AED] shadow-sm' 
                  : 'text-gray-500 hover:bg-gray-100'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {loading && !events.length ? (
          <div className="h-40 bg-gray-100 animate-pulse rounded-lg" />
        ) : tableEvents.length === 0 ? (
          <div className="text-center text-gray-400 py-10">No events in this category</div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-gray-100">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50/50 text-sm text-gray-500 border-b border-gray-100">
                  <th className="px-4 py-3 font-medium">Event name</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Participants</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium w-10"></th>
                </tr>
              </thead>
              <tbody>
                {tableEvents.map(event => (
                  <tr 
                    key={event._id} 
                    className="border-b border-gray-50 hover:bg-[#FAFAFE] transition-colors duration-100 cursor-pointer"
                    onClick={() => navigate(`/events/${event._id}`)}
                  >
                    <td className="px-4 py-4 text-[#111827] font-medium text-sm">{event.title || event.name}</td>
                    <td className="px-4 py-4 text-sm text-gray-500">
                      {event.date ? new Date(event.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'TBD'}
                    </td>
                    <td className="px-4 py-4">
                      <span className={`text-xs font-medium px-2 py-1 rounded-full ${THEMES[event.type]?.bg || 'bg-gray-50'} ${THEMES[event.type]?.accent || 'text-gray-500'}`}>
                        {event.type || "N/A"}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-sm text-gray-600">
                      <span className="inline-flex items-center gap-1">
                        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                        {event.participantCount ?? 0}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`text-xs font-medium px-2.5 py-1 rounded-full border ${STATUS_BADGES[event.status] || 'bg-gray-50 text-gray-500 border-gray-200'}`}>
                        {event.status}
                      </span>
                    </td>
                    <td className="px-4 py-4 relative group text-gray-400 hover:text-gray-600" onClick={(e) => e.stopPropagation()}>
                      <button className="p-1 rounded hover:bg-gray-100">&#8942;</button>
                      <div className="hidden group-hover:block absolute right-4 top-12 bg-white shadow-lg border border-gray-100 rounded-lg w-32 z-10 overflow-hidden">
                        <div className="px-4 py-2.5 text-sm hover:bg-gray-50 cursor-pointer" onClick={() => navigate(`/events/edit/${event._id}`)}>Edit</div>
                        <div className="px-4 py-2.5 text-sm hover:bg-red-50 text-red-500 cursor-pointer">Delete</div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

// ─────────────────────────────────────────
// Event Card Component
// ─────────────────────────────────────────
function EventCard({ event, navigate, variant }) {
  const theme = THEMES[event.type] || THEMES.Other;
  const daysLeft = event.date ? Math.ceil((new Date(event.date) - new Date()) / (1000 * 60 * 60 * 24)) : null;

  // Variant-specific styling
  let cardBorder = '';
  if (variant === 'recommended') cardBorder = 'border border-purple-100/70';
  if (variant === 'trending') cardBorder = 'border border-orange-100/70';

  return (
    <div 
      onClick={() => navigate(`/events/${event._id}`)}
      className={`min-w-[260px] max-w-[280px] p-4 rounded-[16px] shadow-sm cursor-pointer hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 ${theme.bg} ${cardBorder}`}
    >
      {/* Header */}
      <div className="flex justify-between items-start mb-3">
        <div className={`w-10 h-10 rounded-[10px] flex items-center justify-center ${theme.iconBg} text-white font-bold text-sm`}>
          {event.type?.charAt(0) || 'E'}
        </div>
        <div className="flex items-center gap-2">
          {variant === 'trending' && event.score > 0 && (
            <span className="text-[11px] font-medium text-orange-500 bg-orange-50 px-1.5 py-0.5 rounded-md">
              🔥 {Math.round(event.score)}
            </span>
          )}
          {daysLeft !== null && daysLeft > 0 && (
            <span className="text-[11px] font-semibold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded-md">
              {daysLeft}d left
            </span>
          )}
        </div>
      </div>

      {/* Title & Date */}
      <h3 className="text-[15px] font-bold text-[#111827] mb-1 truncate">{event.title || event.name}</h3>
      <p className="text-[12px] text-gray-400 mb-3">
        {event.date ? new Date(event.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'TBD'}
      </p>
      
      {/* Footer */}
      <div className="flex justify-between items-center pt-2 border-t border-black/5">
        <span className={`text-[12px] font-medium ${theme.accent}`}>{event.type}</span>
        <div className="flex items-center gap-2">
          <span className="text-[12px] text-gray-400 flex items-center gap-1">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
            {event.participantCount ?? 0}
          </span>
          <span className={`text-[12px] font-medium ${STATUS_COLORS[event.status] || 'text-gray-500'}`}>
            {event.status}
          </span>
        </div>
      </div>
    </div>
  );
}
