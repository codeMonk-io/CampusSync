import React, { useState, useEffect } from 'react';
import InputField from '../common/InputField';
import Button from '../common/Button';

export default function EventForm({ initialData = null, onSubmit, loading = false }) {
  const [formData, setFormData] = useState({
    title: '',
    date: '',
    time: '',
    venue: '',
    description: '',
    type: 'Seminar'
  });

  useEffect(() => {
    if (initialData) {
      setFormData({
        title: initialData.title || initialData.name || '',
        date: initialData.date ? new Date(initialData.date).toISOString().split('T')[0] : '',
        time: initialData.time || '',
        venue: initialData.venue || initialData.location || '',
        description: initialData.description || '',
        type: initialData.type || 'Seminar'
      });
    }
  }, [initialData]);

  const handleChange = (e, field) => {
    setFormData(prev => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const buttonText = initialData ? 'Save Changes' : 'Create Event';

  return (
    <form onSubmit={handleSubmit} className="bg-white p-6 rounded-[16px] shadow-sm">
      <InputField
        label="Event Title"
        value={formData.title}
        onChange={(e) => handleChange(e, 'title')}
        placeholder="e.g. Campus Hackathon 2026"
        required
      />
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <InputField
          label="Date"
          type="date"
          value={formData.date}
          onChange={(e) => handleChange(e, 'date')}
          required
        />
        <InputField
          label="Time"
          type="time"
          value={formData.time}
          onChange={(e) => handleChange(e, 'time')}
          required
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <InputField
          label="Venue"
          value={formData.venue}
          onChange={(e) => handleChange(e, 'venue')}
          placeholder="e.g. Main Auditorium"
          required
        />
        <div className="flex flex-col">
          <label className="text-sm font-medium text-gray-700 mb-1">Event Type</label>
          <select
            value={formData.type}
            onChange={(e) => handleChange(e, 'type')}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7C3AED] focus:border-transparent transition-all h-[38px]"
            required
          >
            <option value="Seminar">Seminar</option>
            <option value="Workshop">Workshop</option>
            <option value="Hackathon">Hackathon</option>
            <option value="Other">Other</option>
          </select>
        </div>
      </div>

      <div className="flex flex-col mb-6">
        <label className="text-sm font-medium text-gray-700 mb-1">Description</label>
        <textarea
          value={formData.description}
          onChange={(e) => handleChange(e, 'description')}
          placeholder="What is this event about?"
          rows="4"
          required
          className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7C3AED] focus:border-transparent transition-all"
        />
      </div>

      <div className="flex justify-end">
        <Button type="submit" variant="primary" disabled={loading}>
          {loading ? 'Processing...' : buttonText}
        </Button>
      </div>
    </form>
  );
}
