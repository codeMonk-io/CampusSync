import axios from "axios";

const API = axios.create({
  baseURL: "/api"
});

API.interceptors.request.use((req) => {
  const token = localStorage.getItem("token");
  if (token) req.headers.Authorization = `Bearer ${token}`;
  return req;
});

API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem("token");
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default API;

// Events
export const fetchEvents = (type = '', sort = 'nearest') => API.get(`/events?type=${type}&sort=${sort}`);
export const fetchEventById = (id) => API.get(`/events/${id}`);
export const createEvent = (data) => API.post('/events', data);
export const updateEvent = (id, data) => API.put(`/events/${id}`, data);

// Trending & Recommended
export const fetchTrendingEvents = () => API.get('/events/trending');
export const fetchRecommendedEvents = () => API.get('/events/recommended');

// Dashboard
export const fetchDashboardEvents = () => API.get('/registrations/my');

// Event Details & Notices
export const patchEventDescription = (id, description) => API.patch(`/events/${id}`, { description });
export const addEventNotice = (id, notice) => API.post(`/events/${id}/notices`, { notice });
export const deleteEventNotice = (id, index) => API.delete(`/events/${id}/notices/${index}`);

// Dashboard
export const fetchEventDashboard = (id) => API.get(`/events/${id}/dashboard`);
export const exportEventParticipants = (id) => API.get(`/events/${id}/export`, { responseType: 'blob' });
