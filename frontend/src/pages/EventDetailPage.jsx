import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import API from '../api';
import { useAuth } from '../context/AuthContext';
import EventDetailsModal from '../components/events/EventDetailsModal';
import OrganizerDashboardModal from '../components/events/OrganizerDashboardModal';

const Toast = ({ message, type }) => {
  if (!message) return null;
  let bg = 'bg-green-500';
  if (type === 'error') bg = 'bg-red-500';
  if (type === 'warning') bg = 'bg-yellow-500';
  if (type === 'info') bg = 'bg-gray-500';
  return (
    <div className={`fixed bottom-4 right-4 ${bg} text-white px-4 py-2 rounded-md shadow-lg z-50 transition-opacity`}>
      {message}
    </div>
  );
};

export default function EventDetailPage() {
  const { id } = useParams();
  const { user: authUser } = useAuth();
  const [event, setEvent] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [toast, setToast] = useState({ message: '', type: '' });
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);

  // Registration state
  const [regCount, setRegCount] = useState(0);
  const [isRegistered, setIsRegistered] = useState(false);
  const [regLoading, setRegLoading] = useState(true);
  const [submittingReg, setSubmittingReg] = useState(false);
  const [reminderOffset, setReminderOffset] = useState(24);

  // Event Details & Notices modal state
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [dashboardModalOpen, setDashboardModalOpen] = useState(false);

  // Current user — prefer auth context, fall back to localStorage for legacy compat
  const currentUser = {
    id: authUser?.id || localStorage.getItem('userId') || '000000000000000000000000',
    name: authUser?.name || 'Current User'
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: '', type: '' }), 3000);
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [eventRes, commentsRes, regRes] = await Promise.all([
          API.get(`/events/${id}`),
          API.get(`/events/${id}/comments`),
          API.get(`/events/${id}/registrations`).catch(() => ({ data: { count: 0, isRegistered: false } }))
        ]);
        
        setEvent(eventRes.data);
        
        // Registration Initialization
        setRegCount(regRes.data.count || 0);
        setIsRegistered(regRes.data.isRegistered || false);
        setRegLoading(false);

        // Handle assumed backend shapes safely
        const fetchedComments = commentsRes.data.comments || commentsRes.data;
        if (Array.isArray(fetchedComments)) {
          setComments(fetchedComments);
        }

        if (commentsRes.data.nextCursor) {
          setHasMore(true);
          setCursor(commentsRes.data.nextCursor);
        } else if (Array.isArray(fetchedComments) && fetchedComments.length === 20) {
          setHasMore(true);
          setCursor(fetchedComments[19].createdAt);
        } else {
          setHasMore(false);
        }
      } catch (err) {
        console.error("Failed to load details", err);
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchData();
  }, [id]);

  // Socket IO Sync
  useEffect(() => {
    if (!id) return;
    const socket = io('http://localhost:5000');
    socket.emit('join-event', id);
    
    socket.on('registration-update', (data) => {
      if (data && data.count !== undefined) {
        setRegCount(data.count);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [id]);

  const loadMoreComments = async () => {
    if (!cursor) return;
    try {
      const res = await API.get(`/events/${id}/comments?cursor=${cursor}`);
      const newComments = res.data.comments || res.data;
      
      if (Array.isArray(newComments)) {
        setComments(prev => [...prev, ...newComments]);
      }
      
      if (res.data.nextCursor) {
        setHasMore(true);
        setCursor(res.data.nextCursor);
      } else if (Array.isArray(newComments) && newComments.length === 20) {
        setHasMore(true);
        setCursor(newComments[19].createdAt);
      } else {
        setHasMore(false);
      }
    } catch (err) {
      console.error(err);
      showToast('Failed to load more comments', 'error');
    }
  };

  const handleRegister = async () => {
    const token = localStorage.getItem('token');
    if (!token && (!currentUser || currentUser.name === 'Mock User')) {
      showToast('Please log in to register', 'warning');
      return;
    }

    setSubmittingReg(true);
    try {
      await API.post(`/events/${id}/register`, { reminderOffset });
      setIsRegistered(true);
      showToast("You're registered! Reminder set.", 'success');
    } catch (err) {
      if (err.response && err.response.status === 400 && err.response.data.message === 'Already registered') {
        showToast("You're already registered!", 'warning');
        setIsRegistered(true);
      } else {
        showToast("Registration failed. Try again.", 'error');
      }
    } finally {
      setSubmittingReg(false);
    }
  };

  const handleUnregister = async () => {
    setSubmittingReg(true);
    try {
      await API.delete(`/events/${id}/register`);
      setIsRegistered(false);
      showToast("You've unregistered.", 'info');
    } catch (err) {
      showToast('Failed to unregister. Try again.', 'error');
    } finally {
      setSubmittingReg(false);
    }
  };

  const handlePostComment = async () => {
    if (!newComment.trim()) return;
    
    const tempId = Date.now().toString();
    const optimisticComment = {
      _id: tempId,
      text: newComment,
      user: {
        _id: currentUser.id,
        name: currentUser.name || "User"
      },
      createdAt: new Date().toISOString(),
      isOptimistic: true
    };

    setComments(prev => [optimisticComment, ...prev]);
    setNewComment('');

    try {
      const res = await API.post(`/events/${id}/comments`, {
        text: optimisticComment.text,
        userName: optimisticComment.user.name,
        userId: optimisticComment.user._id
      });
      
      setComments(prev => prev.map(c => c._id === tempId ? res.data : c));
      showToast('Comment posted!', 'success');
    } catch (err) {
      setComments(prev => prev.filter(c => c._id !== tempId));
      showToast('Failed to post comment', 'error');
    }
  };

  const handleDeleteComment = async (commentId) => {
    const commentToDelete = comments.find(c => c._id === commentId);
    if (!commentToDelete) return;
    
    setComments(prev => prev.filter(c => c._id !== commentId));

    try {
      await API.delete(`/comments/${commentId}`);
    } catch (err) {
      setComments(prev => {
        const newComments = [commentToDelete, ...prev];
        return newComments.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
      });
      showToast('Failed to delete comment', 'error');
    }
  };

  const timeAgo = (dateStr) => {
    if (!dateStr) return 'Unknown time';
    const diff = Math.floor((new Date() - new Date(dateStr)) / 60000);
    if (diff < 1) return 'Just now';
    if (diff < 60) return `${diff} mins ago`;
    if (diff < 1440) return `${Math.floor(diff / 60)} hours ago`;
    return `${Math.floor(diff / 1440)} days ago`;
  };

  /** Callback from EventDetailsModal: sync optimistic updates back to page state */
  const handleEventUpdate = (updatedEvent) => {
    setEvent((prev) => ({ ...prev, ...updatedEvent }));
  };

  const isOrganizer = currentUser.id === (event?.organizer?._id || event?.organizer);

  if (loading) return <div className="p-8 text-center text-gray-500">Loading...</div>;
  if (!event) return <div className="p-8 text-center text-red-500">Event not found</div>;

  return (
    <div className="bg-white rounded-[16px] p-6 shadow-sm mx-auto max-w-4xl mt-6">
      {/* Title + View Details button */}
      <div className="flex items-start justify-between gap-4 mb-2">
        <h1 className="text-3xl font-bold">{event.title || event.name}</h1>
        <button
          onClick={() => setDetailsModalOpen(true)}
          className="shrink-0 flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#7C3AED] bg-[#7C3AED]/10 hover:bg-[#7C3AED]/20 border border-[#7C3AED]/20 rounded-xl transition-all hover:shadow-md hover:shadow-[#7C3AED]/10"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          View Details
        </button>
        {isOrganizer && (
          <button
            onClick={() => setDashboardModalOpen(true)}
            className="shrink-0 flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#7C3AED] hover:bg-[#6D28D9] rounded-xl transition-all hover:shadow-md hover:shadow-[#7C3AED]/20"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 11-4 0V5" />
            </svg>
            View Dashboard
          </button>
        )}
      </div>
      <p className="text-gray-600 mb-6">{event.description || 'No description available for this event.'}</p>
      
      {/* Registration Section */}
      <div className="mb-8 p-6 bg-gray-50 rounded-[10px] border border-gray-100 flex flex-col items-start w-fit">
        {regLoading ? (
            <div className="animate-pulse flex flex-col items-center">
               <div className="w-[160px] h-[40px] bg-gray-200 rounded-[10px] mb-2" />
               <div className="w-[100px] h-[16px] bg-gray-200 rounded-full" />
            </div>
        ) : (
            <>
              {!isRegistered && (
                <div className="mb-3">
                  <label className="block text-xs text-gray-500 mb-1">Remind me:</label>
                  <select 
                     value={reminderOffset}
                     onChange={(e) => setReminderOffset(Number(e.target.value))}
                     className="text-sm border border-gray-300 rounded px-2 py-1 outline-none text-[#111827] bg-white cursor-pointer"
                  >
                    <option value={24}>1 day before</option>
                    <option value={3}>3 hours before</option>
                    <option value={0.5}>30 minutes before</option>
                  </select>
                </div>
              )}
              
              <button 
                onClick={isRegistered ? handleUnregister : handleRegister}
                disabled={submittingReg}
                className={`w-[160px] h-[40px] flex items-center justify-center text-[14px] font-bold rounded-[10px] transition-colors ${
                  isRegistered 
                   ? 'bg-white text-[#7C3AED] border border-[#7C3AED] hover:bg-gray-50'
                   : 'bg-[#7C3AED] text-white hover:bg-[#6D28D9]'
                } disabled:opacity-50`}
              >
                {submittingReg ? (
                  <svg className="animate-spin h-5 w-5 mr-2" viewBox="0 0 24 24">
                     <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                     <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : (
                  isRegistered ? 'Unregister' : 'Register Now'
                )}
              </button>

              <div className="mt-2 flex items-center space-x-2">
                <span className="text-[13px] text-gray-500">{regCount} people registered</span>
                <div className="flex items-center space-x-1">
                   <div className="w-[4px] h-[4px] bg-green-500 rounded-full animate-pulse shadow-[0_0_4px_#22c55e]"></div>
                   <span className="text-[12px] text-green-500 font-medium">Live</span>
                </div>
              </div>
            </>
        )}
      </div>
      
      <div className="border-t border-gray-100 pt-8 mt-8">
        <h2 className="text-[18px] font-bold text-[#111827] mb-6">Discussion</h2>
        
        <div className="mb-6 space-y-4">
          {comments.map((comment, idx) => {
            const authorName = comment.user?.name || comment.userName || 'User';
            const authorId = comment.user?._id || comment.userId;
            const isOwner = authorId?.toString() === currentUser.id?.toString();

            return (
              <div key={comment._id || idx} className={`flex ${comment.isOptimistic ? 'opacity-50' : 'opacity-100'}`}>
                <div className="flex-shrink-0 mr-4">
                  <div className="w-[36px] h-[36px] rounded-full bg-[#EDE9FE] text-[#7C3AED] flex items-center justify-center font-bold text-sm">
                    {authorName.charAt(0).toUpperCase()}
                  </div>
                </div>
                <div className="flex-grow pb-4 border-b border-gray-50 last:border-0 relative group">
                  <div className="flex items-baseline space-x-2">
                    <span className="font-bold text-[14px] text-[#111827]">{authorName}</span>
                    <span className="text-[12px] text-gray-400">{timeAgo(comment.createdAt)}</span>
                  </div>
                  <p className="text-[14px] text-[#374151] mt-1">{comment.text}</p>
                  
                  {isOwner && (
                    <button 
                      onClick={() => handleDeleteComment(comment._id)}
                      className="absolute right-0 top-0 text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                      title="Delete Comment"
                    >
                      <svg className="w-[16px] h-[16px]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {hasMore && (
            <button 
              onClick={loadMoreComments}
              className="w-full text-center py-2 text-sm text-[#7C3AED] hover:underline"
            >
              Load more
            </button>
          )}
        </div>

        <div className="mt-4">
          <textarea
            value={newComment}
            onChange={e => setNewComment(e.target.value)}
            className="w-full rounded-[10px] border border-[#E5E7EB] p-3 text-sm focus:outline-none focus:ring-1 focus:ring-[#7C3AED] min-h-[80px]"
            placeholder="Write a comment..."
          />
          <div className="flex justify-end mt-2">
            <button
              onClick={handlePostComment}
              className="bg-[#7C3AED] text-white px-5 py-2 rounded-[10px] text-sm font-medium hover:bg-[#6D28D9] transition-colors"
            >
              Post
            </button>
          </div>
        </div>
      </div>
      <Toast message={toast.message} type={toast.type} />

      {/* Event Details & Notices Modal */}
      <EventDetailsModal
        isOpen={detailsModalOpen}
        onClose={() => setDetailsModalOpen(false)}
        event={event}
        currentUserId={currentUser.id}
        onEventUpdate={handleEventUpdate}
      />

      {/* Organizer Dashboard Modal */}
      <OrganizerDashboardModal
        isOpen={dashboardModalOpen}
        onClose={() => setDashboardModalOpen(false)}
        eventId={event._id}
      />
    </div>
  );
}
