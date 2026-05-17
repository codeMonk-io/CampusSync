import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import EventForm from '../../components/events/EventForm';
import { createEvent } from '../../api';

export default function CreateEventPage() {
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleCreate = async (formData) => {
    setLoading(true);
    setError(null);
    try {
      // API call to create event
      await createEvent(formData);
      navigate('/events');
    } catch (err) {
      console.error(err);
      setError('Failed to create event. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-8 px-4 sm:px-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Create New Event</h1>
        <p className="text-gray-500 mt-2">Fill in the details below to host a new event on CampusSync.</p>
      </div>

      {error && <div className="mb-4 bg-red-50 text-red-500 p-4 rounded-md font-medium">{error}</div>}

      <EventForm onSubmit={handleCreate} loading={loading} />
    </div>
  );
}
