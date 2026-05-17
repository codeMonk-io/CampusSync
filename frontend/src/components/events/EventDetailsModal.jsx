/**
 * EventDetailsModal.jsx
 * 
 * A modal dialog for viewing/editing event details & notices.
 * 
 * Role-based behavior:
 *   - ORGANIZER: Can edit description, add notices, and delete notices.
 *   - NON-ORGANIZER: Read-only view of description and notices.
 * 
 * Props:
 *   - isOpen (bool): Whether the modal is visible.
 *   - onClose (fn): Callback to close the modal.
 *   - event (object): The event data (must include _id, description, notices, organizer, title).
 *   - currentUserId (string): The logged-in user's ID.
 *   - onEventUpdate (fn): Callback to propagate updated event data to the parent.
 */
import React, { useState, useEffect, useRef } from 'react';
import { patchEventDescription, addEventNotice, deleteEventNotice } from '../../api';

export default function EventDetailsModal({ isOpen, onClose, event, currentUserId, onEventUpdate }) {
  // ---- Local state for modal content ----
  const [description, setDescription] = useState('');
  const [notices, setNotices] = useState([]);
  const [newNotice, setNewNotice] = useState('');
  const [isEditingDesc, setIsEditingDesc] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [descSaving, setDescSaving] = useState(false);
  const [noticeSaving, setNoticeSaving] = useState(false);

  const descTextareaRef = useRef(null);
  const noticeInputRef = useRef(null);

  // Determine if the current user is the event organizer
  const organizerId = event?.organizer?._id?.toString() || event?.organizer?.toString() || '';
  const isOrganizer = currentUserId && organizerId === currentUserId;

  // Sync local state when event prop changes or modal opens
  useEffect(() => {
    if (isOpen && event) {
      setDescription(event.description || '');
      setNotices(event.notices || []);
      setError('');
      setIsEditingDesc(false);
      setNewNotice('');
    }
  }, [isOpen, event]);

  // Auto-focus description textarea when editing starts
  useEffect(() => {
    if (isEditingDesc && descTextareaRef.current) {
      descTextareaRef.current.focus();
      descTextareaRef.current.setSelectionRange(
        descTextareaRef.current.value.length,
        descTextareaRef.current.value.length
      );
    }
  }, [isEditingDesc]);

  // Close modal on Escape key
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  // ---- Handlers ----

  /** Save updated description (optimistic UI) */
  const handleSaveDescription = async () => {
    if (!event?._id) return;
    setDescSaving(true);
    setError('');

    // Optimistic: update parent immediately
    const prevDescription = event.description;
    onEventUpdate({ ...event, description });

    try {
      await patchEventDescription(event._id, description);
      setIsEditingDesc(false);
    } catch (err) {
      // Rollback on failure
      setDescription(prevDescription);
      onEventUpdate({ ...event, description: prevDescription });
      setError('Failed to update description. Please try again.');
    } finally {
      setDescSaving(false);
    }
  };

  /** Add a new notice (optimistic UI) */
  const handleAddNotice = async () => {
    const trimmed = newNotice.trim();
    if (!trimmed || !event?._id) return;
    setNoticeSaving(true);
    setError('');

    // Optimistic: append notice locally
    const prevNotices = [...notices];
    const optimisticNotices = [...notices, trimmed];
    setNotices(optimisticNotices);
    setNewNotice('');
    onEventUpdate({ ...event, notices: optimisticNotices });

    try {
      const res = await addEventNotice(event._id, trimmed);
      // Sync with server response
      setNotices(res.data.notices || optimisticNotices);
      onEventUpdate({ ...event, notices: res.data.notices || optimisticNotices });
    } catch (err) {
      // Rollback
      setNotices(prevNotices);
      onEventUpdate({ ...event, notices: prevNotices });
      setError('Failed to add notice. Please try again.');
    } finally {
      setNoticeSaving(false);
    }
  };

  /** Delete a notice by index (optimistic UI) */
  const handleDeleteNotice = async (index) => {
    if (!event?._id) return;
    setError('');

    // Optimistic: remove notice locally
    const prevNotices = [...notices];
    const optimisticNotices = notices.filter((_, i) => i !== index);
    setNotices(optimisticNotices);
    onEventUpdate({ ...event, notices: optimisticNotices });

    try {
      const res = await deleteEventNotice(event._id, index);
      setNotices(res.data.notices || optimisticNotices);
      onEventUpdate({ ...event, notices: res.data.notices || optimisticNotices });
    } catch (err) {
      // Rollback
      setNotices(prevNotices);
      onEventUpdate({ ...event, notices: prevNotices });
      setError('Failed to delete notice. Please try again.');
    }
  };

  // ---- Render ----
  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop overlay */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal container */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col animate-[modalSlideIn_0.25s_ease-out]"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-details-modal-title"
        >
          {/* ─── Header ─── */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-[#7C3AED]/5 to-[#A78BFA]/5">
            <div className="flex items-center gap-3">
              {/* Icon */}
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#A78BFA] flex items-center justify-center shadow-md">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div>
                <h2 id="event-details-modal-title" className="text-lg font-bold text-[#111827]">
                  Event Details & Notices
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">{event?.title || 'Event'}</p>
              </div>
            </div>

            {/* Close button */}
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
              aria-label="Close modal"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* ─── Scrollable body ─── */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">

            {/* Error banner */}
            {error && (
              <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">
                <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                {error}
              </div>
            )}

            {/* ─── Section: Description ─── */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider flex items-center gap-2">
                  <svg className="w-4 h-4 text-[#7C3AED]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h7" />
                  </svg>
                  Description
                </h3>
                {/* Edit button — only visible to organizer */}
                {isOrganizer && !isEditingDesc && (
                  <button
                    onClick={() => setIsEditingDesc(true)}
                    className="flex items-center gap-1.5 text-xs font-medium text-[#7C3AED] hover:text-[#6D28D9] bg-[#7C3AED]/10 hover:bg-[#7C3AED]/20 px-3 py-1.5 rounded-lg transition-colors"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                    Edit
                  </button>
                )}
              </div>

              {isEditingDesc ? (
                /* Editable description textarea */
                <div className="space-y-3">
                  <textarea
                    ref={descTextareaRef}
                    className="w-full rounded-xl border border-[#7C3AED]/30 p-4 text-sm text-[#374151] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/40 focus:border-[#7C3AED] min-h-[120px] resize-y transition-all bg-[#7C3AED]/[0.02]"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Enter event description..."
                  />
                  <div className="flex items-center gap-2 justify-end">
                    <button
                      onClick={() => {
                        setIsEditingDesc(false);
                        setDescription(event?.description || '');
                      }}
                      className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveDescription}
                      disabled={descSaving}
                      className="px-5 py-2 text-sm font-medium text-white bg-[#7C3AED] hover:bg-[#6D28D9] rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2 shadow-md shadow-[#7C3AED]/25"
                    >
                      {descSaving && (
                        <svg className="animate-spin w-3.5 h-3.5" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                      )}
                      Save
                    </button>
                  </div>
                </div>
              ) : (
                /* Read-only description display */
                <div className="bg-gray-50 rounded-xl p-4 text-sm text-[#374151] leading-relaxed border border-gray-100">
                  {description || <span className="italic text-gray-400">No description provided yet.</span>}
                </div>
              )}
            </div>

            {/* ─── Section: Organizer Info ─── */}
            {(event?.organizer?.name || event?.organizer?.email) && (
              <div>
                <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <svg className="w-4 h-4 text-[#7C3AED]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  Organizer
                </h3>
                <div className="flex items-center gap-3 bg-[#F5F3FF] rounded-xl p-4 border border-[#EDE9FE]">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#7C3AED] to-[#A78BFA] flex items-center justify-center text-white font-bold text-sm shadow-md">
                    {(event.organizer.name || 'O').charAt(0).toUpperCase()}
                  </div>
                  <div>
                    {event.organizer.name && (
                      <p className="text-sm font-semibold text-[#111827]">{event.organizer.name}</p>
                    )}
                    {event.organizer.email && (
                      <p className="text-xs text-gray-500">{event.organizer.email}</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ─── Section: Important Notices ─── */}
            <div>
              <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3 flex items-center gap-2">
                <svg className="w-4 h-4 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
                Important Notices
                {notices.length > 0 && (
                  <span className="ml-1 text-xs font-normal bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
                    {notices.length}
                  </span>
                )}
              </h3>

              {/* Notice list */}
              {notices.length === 0 ? (
                <div className="bg-gray-50 rounded-xl p-4 text-sm text-gray-400 italic border border-gray-100 text-center">
                  No notices posted yet.
                </div>
              ) : (
                <ul className="space-y-2">
                  {notices.map((notice, idx) => (
                    <li
                      key={idx}
                      className="group flex items-start gap-3 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/60 rounded-xl px-4 py-3 transition-all hover:shadow-sm"
                    >
                      {/* Warning icon bullet */}
                      <div className="shrink-0 mt-0.5">
                        <div className="w-6 h-6 rounded-lg bg-amber-100 flex items-center justify-center">
                          <svg className="w-3.5 h-3.5 text-amber-600" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                          </svg>
                        </div>
                      </div>
                      <span className="text-sm text-[#92400E] leading-relaxed flex-1">{notice}</span>

                      {/* Delete button — only for organizer */}
                      {isOrganizer && (
                        <button
                          onClick={() => handleDeleteNotice(idx)}
                          className="shrink-0 opacity-0 group-hover:opacity-100 w-7 h-7 flex items-center justify-center rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50 transition-all"
                          title="Delete notice"
                          aria-label={`Delete notice ${idx + 1}`}
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              {/* Add notice — only for organizer */}
              {isOrganizer && (
                <div className="mt-4 flex items-center gap-2">
                  <input
                    ref={noticeInputRef}
                    type="text"
                    value={newNotice}
                    onChange={(e) => setNewNotice(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && newNotice.trim()) handleAddNotice();
                    }}
                    placeholder="Type a new notice..."
                    className="flex-1 rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300/50 focus:border-amber-300 transition-all placeholder:text-gray-400"
                  />
                  <button
                    onClick={handleAddNotice}
                    disabled={noticeSaving || !newNotice.trim()}
                    className="px-4 py-2.5 text-sm font-medium text-white bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 rounded-xl transition-all disabled:opacity-50 flex items-center gap-1.5 shadow-md shadow-amber-500/25"
                  >
                    {noticeSaving ? (
                      <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                      </svg>
                    )}
                    Add
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* ─── Footer ─── */}
          <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/50 flex justify-end">
            <button
              onClick={onClose}
              className="px-5 py-2 text-sm font-medium text-gray-600 hover:text-gray-800 bg-white border border-gray-200 hover:border-gray-300 rounded-xl transition-colors shadow-sm"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
