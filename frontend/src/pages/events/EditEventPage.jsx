import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import EventForm from '../../components/events/EventForm';
import { fetchEventById, updateEvent } from '../../api';

export default function EditEventPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [eventData, setEventData] = useState(null);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingSubmit, setLoadingSubmit] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadEvent = async () => {
      try {
        const res = await fetchEventById(id);
        setEventData(res.data);
      } catch (err) {
        console.error(err);
        setError('Failed to load event data. It may not exist.');
      } finally {
        setLoadingInitial(false);
      }
    };
    loadEvent();
  }, [id]);

  const handleUpdate = async (formData) => {
    setLoadingSubmit(true);
    setError(null);
    try {
      await updateEvent(id, formData);
      navigate('/events');
    } catch (err) {
      console.error(err);
      setError('Failed to update event. Please try again.');
    } finally {
      setLoadingSubmit(false);
    }
  };

  if (loadingInitial) {
    return (
      <div className="max-w-3xl mx-auto py-8 px-4 flex justify-center">
        <div className="animate-pulse bg-gray-200 h-96 w-full rounded-[16px]"></div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto py-8 px-4 sm:px-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Edit Event</h1>
        <p className="text-gray-500 mt-2">Update the details for this event below.</p>
      </div>

      {error && <div className="mb-4 bg-red-50 text-red-500 p-4 rounded-md font-medium">{error}</div>}

      {eventData && (
        <EventForm initialData={eventData} onSubmit={handleUpdate} loading={loadingSubmit} />
      )}
    </div>
  );
}
