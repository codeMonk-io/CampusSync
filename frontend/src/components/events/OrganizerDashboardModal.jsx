/**
 * OrganizerDashboardModal.jsx
 * 
 * An advanced analytics system for event organizers.
 * Features:
 *  - Advanced Metrics (Engagement, Recent Activity, etc.)
 *  - Interactive Registrations Over Time Chart (Recharts)
 *  - Backend-powered CSV Export
 *  - Real-time aggregation data
 */
import React, { useState, useEffect } from 'react';
import { fetchEventDashboard, exportEventParticipants } from '../../api';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';

export default function OrganizerDashboardModal({ isOpen, onClose, eventId }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  // Fetch stats when modal opens
  useEffect(() => {
    if (isOpen && eventId) {
      const getStats = async () => {
        setLoading(true);
        setError('');
        try {
          const res = await fetchEventDashboard(eventId);
          setStats(res.data);
        } catch (err) {
          console.error('Failed to load dashboard stats', err);
          setError('Failed to load comprehensive dashboard data.');
        } finally {
          setLoading(false);
        }
      };
      getStats();
    }
  }, [isOpen, eventId]);

  // Handle CSV Export (Calls backend endpoint)
  const handleExportCSV = async () => {
    if (!eventId) return;
    setExporting(true);
    try {
      const response = await exportEventParticipants(eventId);
      
      // Create a blob from the response data
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      
      // Set filename
      const fileName = `participants_${(stats?.eventInfo?.title || 'event').replace(/\s+/g, '_')}.csv`;
      link.setAttribute('download', fileName);
      
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('CSV Export failed', err);
      alert('Failed to export CSV. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  // Handle closing modal
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] transition-opacity"
        onClick={onClose}
      />

      {/* Modal Container */}
      <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
        <div
          className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[95vh] overflow-hidden flex flex-col animate-[modalSlideIn_0.25s_ease-out]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-8 py-5 border-b border-gray-100 flex items-center justify-between bg-white sticky top-0 z-10">
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#7C3AED] to-[#4F46E5] flex items-center justify-center shadow-lg shadow-[#7C3AED]/20">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 8v8m-4-5v5m-4-2v2m-2 4h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-[#111827]">Advanced Insights</h2>
                <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-sm text-gray-500 font-medium">{stats?.eventInfo?.title}</span>
                    {stats?.eventStatus && (
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                            stats.eventStatus === 'Upcoming' ? 'bg-blue-100 text-blue-600' :
                            stats.eventStatus === 'Ongoing' ? 'bg-green-100 text-green-600 animate-pulse' :
                            'bg-gray-100 text-gray-600'
                        }`}>
                            {stats.eventStatus}
                        </span>
                    )}
                </div>
              </div>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl transition-colors text-gray-400">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar bg-[#F9FAFB]">
            {loading ? (
              <div className="py-24 flex flex-col items-center justify-center">
                <div className="w-12 h-12 border-4 border-[#7C3AED]/20 border-t-[#7C3AED] rounded-full animate-spin"></div>
                <p className="mt-4 text-gray-500 font-medium">Analyzing engagement trends...</p>
              </div>
            ) : error ? (
              <div className="py-16 text-center bg-red-50 rounded-2xl border border-red-100 mx-auto max-w-md">
                <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-7 h-7 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                </div>
                <h3 className="text-red-800 font-bold text-lg">Failed to load data</h3>
                <p className="text-red-600 text-sm mt-1">{error}</p>
              </div>
            ) : stats ? (
              <>
                {/* Section 1: Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <MetricCard 
                    label="Total Registrations" 
                    value={stats.totalRegistrations ?? 0} 
                    sub={`${stats.availableSlots ?? 0} slots remaining`} 
                    icon="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2m16-10a4 4 0 11-8 0 4 4 0 018 0z"
                    color="green"
                  />
                  <MetricCard 
                    label="Total Comments" 
                    value={stats.totalComments ?? 0} 
                    sub="Discussion activity" 
                    icon="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
                    color="purple"
                  />
                  <MetricCard 
                    label="Engagement Rate" 
                    value={`${stats.engagementRate ?? 0}%`} 
                    sub="Comments vs Regs" 
                    icon="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                    color="blue"
                  />
                  <MetricCard 
                    label="Recent Activity" 
                    value={stats.recentRegistrations ?? 0} 
                    sub="Last 7 days" 
                    icon="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    color="pink"
                  />
                </div>

                {/* Section 2: Registration Trends Chart */}
                <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                  <div className="flex items-center justify-between mb-8">
                    <div>
                      <h3 className="text-lg font-bold text-[#111827]">Registrations Over Time</h3>
                      <p className="text-sm text-gray-500">Daily growth metrics for your event</p>
                    </div>
                    <div className="flex items-center gap-2 px-3 py-1 bg-green-50 rounded-full border border-green-100">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                      <span className="text-[10px] font-bold text-green-600 uppercase tracking-widest">Real-time Data</span>
                    </div>
                  </div>
                  
                  <div className="h-[300px] w-full">
                    {stats.registrationsPerDay && stats.registrationsPerDay.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={stats.registrationsPerDay}>
                          <defs>
                            <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.1}/>
                              <stop offset="95%" stopColor="#7C3AED" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                          <XAxis 
                            dataKey="date" 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{ fontSize: 12, fill: '#6B7280' }}
                            dy={10}
                            tickFormatter={(str) => {
                              const date = new Date(str);
                              return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
                            }}
                          />
                          <YAxis 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{ fontSize: 12, fill: '#6B7280' }}
                          />
                          <Tooltip 
                            contentStyle={{ 
                              borderRadius: '12px', 
                              border: 'none', 
                              boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                              padding: '12px' 
                            }} 
                            labelFormatter={(str) => new Date(str).toLocaleDateString(undefined, { dateStyle: 'long' })}
                          />
                          <Area 
                            type="monotone" 
                            dataKey="count" 
                            name="Registrations" 
                            stroke="#7C3AED" 
                            strokeWidth={3} 
                            fillOpacity={1} 
                            fill="url(#colorCount)" 
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center border-2 border-dashed border-gray-100 rounded-2xl">
                         <p className="text-gray-400 text-sm">Not enough data to display trend chart yet.</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Section 3: Participants List & Info */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Left Column: Event Metadata */}
                  <div className="lg:col-span-1 space-y-6">
                    <section className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                      <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-6 flex items-center gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Quick Stats
                      </h3>
                      <div className="space-y-6">
                        <div className="flex justify-between items-center pb-4 border-b border-gray-50">
                          <span className="text-sm text-gray-500">Registration CR</span>
                          <span className="text-sm font-bold text-[#111827]">{stats.conversionRate}%</span>
                        </div>
                        <div className="flex justify-between items-center pb-4 border-b border-gray-50">
                          <span className="text-sm text-gray-500">Total Views</span>
                          <span className="text-sm font-bold text-[#111827]">{stats.totalViews}</span>
                        </div>
                        <div className="flex justify-between items-center pb-4 border-b border-gray-50">
                          <span className="text-sm text-gray-500">Likes / Saves</span>
                          <span className="text-sm font-bold text-[#111827]">{stats.likesCount}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-500">Status</span>
                          <span className="text-[11px] font-bold text-[#111827] uppercase tracking-wider">{stats.eventStatus}</span>
                        </div>
                      </div>
                    </section>

                    {/* Quick Info */}
                    <section className="bg-gradient-to-br from-[#7C3AED] to-[#4F46E5] rounded-2xl p-6 text-white shadow-lg shadow-[#7C3AED]/20">
                      <h3 className="text-xs font-bold text-white/60 uppercase tracking-widest mb-4">Event Context</h3>
                      <div className="space-y-4">
                        <div className="flex items-start gap-3">
                          <div className="mt-1 bg-white/20 p-1.5 rounded-lg">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                          </div>
                          <div>
                            <p className="text-[10px] font-bold text-white/60 uppercase">Venue</p>
                            <p className="text-sm font-bold">{stats.eventInfo?.venue}</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-3">
                          <div className="mt-1 bg-white/20 p-1.5 rounded-lg">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                          </div>
                          <div>
                            <p className="text-[10px] font-bold text-white/60 uppercase">Date & Time</p>
                            <p className="text-sm font-bold">{stats.eventInfo?.date ? new Date(stats.eventInfo.date).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'N/A'}</p>
                          </div>
                        </div>
                      </div>
                    </section>
                  </div>

                  {/* Right Column: List */}
                  <div className="lg:col-span-2">
                    <section className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
                      <div className="px-6 py-5 border-b border-gray-50 flex items-center justify-between">
                        <div>
                          <h3 className="text-sm font-bold text-[#111827]">Recent Participants</h3>
                          <p className="text-xs text-gray-400 font-medium">Top 10 latest attendees</p>
                        </div>
                        <button 
                          onClick={handleExportCSV}
                          disabled={exporting || !stats.registeredUsers || stats.registeredUsers.length === 0}
                          className="flex items-center gap-2 text-[11px] font-bold bg-[#111827] text-white px-4 py-2 rounded-xl hover:bg-black transition-all disabled:opacity-30"
                        >
                          {exporting ? (
                             <div className="w-3 h-3 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                          ) : (
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                            </svg>
                          )}
                          Download CSV
                        </button>
                      </div>
                      
                      <div className="overflow-x-auto">
                        {!stats.registeredUsers || stats.registeredUsers.length === 0 ? (
                          <div className="py-20 text-center flex flex-col items-center">
                            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4 text-gray-300">
                                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                                </svg>
                            </div>
                            <h4 className="text-gray-500 font-bold">No participants yet</h4>
                            <p className="text-gray-400 text-xs mt-1">Growth takes time, keep engaging!</p>
                          </div>
                        ) : (
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-gray-50/50">
                                <th className="px-6 py-3 text-[11px] font-bold text-gray-400 uppercase tracking-widest">Name</th>
                                <th className="px-6 py-3 text-[11px] font-bold text-gray-400 uppercase tracking-widest">Email</th>
                                <th className="px-6 py-3 text-[11px] font-bold text-gray-400 uppercase tracking-widest">Joined</th>
                              </tr>
                            </thead>
                            <tbody>
                              {stats.registeredUsers.slice(0, 10).map((user, i) => (
                                <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                                  <td className="px-6 py-4 text-[13px] font-bold text-gray-700">{user.name}</td>
                                  <td className="px-6 py-4 text-[13px] text-gray-500">{user.email}</td>
                                  <td className="px-6 py-4 text-[11px] text-gray-400">{user.registeredAt ? new Date(user.registeredAt).toLocaleDateString() : 'N/A'}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    </section>
                  </div>
                </div>
              </>
            ) : (
              <div className="py-24 text-center">
                <p className="text-gray-400">No data available for this event.</p>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-8 py-5 bg-white border-t border-gray-100 flex justify-between items-center">
            <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse shadow-[0_0_8px_#22c55e]"></div>
                <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">Live System Update</span>
            </div>
            <button
              onClick={onClose}
              className="px-8 py-2.5 bg-[#111827] text-white text-sm font-bold rounded-xl hover:bg-black transition-all shadow-lg shadow-black/10"
            >
              Close Dashboard
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

// Helper Components
function MetricCard({ label, value, sub, icon, color }) {
  const colorStyles = {
    green: 'bg-green-50 text-green-600 border-green-100',
    blue: 'bg-blue-50 text-blue-600 border-blue-100',
    purple: 'bg-purple-50 text-purple-600 border-purple-100',
    pink: 'bg-pink-50 text-pink-600 border-pink-100',
  };

  return (
    <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm transition-all hover:shadow-md cursor-default">
      <div className="flex items-center gap-3 mb-4">
        <div className={`p-2.5 rounded-xl border ${colorStyles[color]}`}>
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={icon} />
          </svg>
        </div>
        <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">{label}</span>
      </div>
      <div className="flex flex-col">
        <span className="text-3xl font-black text-gray-900 tracking-tight">{value}</span>
        <span className="text-[10px] font-bold text-gray-400 mt-1 uppercase tracking-tight">{sub}</span>
      </div>
    </div>
  );
}
