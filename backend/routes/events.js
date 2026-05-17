const express = require('express');
const router = express.Router();
const eventController = require('../controllers/eventController');
const dashboardController = require('../controllers/dashboardController');
const auth = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/events
router.get('/', asyncHandler((req, res, next) => eventController.getEvents(req, res, next)));

// GET /api/events/trending (public)
router.get('/trending', asyncHandler((req, res, next) => eventController.getTrending(req, res, next)));

// GET /api/events/recommended (auth required — uses user's registration history)
router.get('/recommended', auth, asyncHandler((req, res, next) => eventController.getRecommended(req, res, next)));

// POST /api/events (auth required)
router.post('/', auth, asyncHandler((req, res, next) => eventController.createEvent(req, res, next)));

// GET /api/events/:id
router.get('/:id', asyncHandler((req, res, next) => eventController.getEventById(req, res, next)));

// PUT /api/events/:id (auth required)
router.put('/:id', auth, asyncHandler((req, res, next) => eventController.updateEvent(req, res, next)));

// DELETE /api/events/:id (auth required)
router.delete('/:id', auth, asyncHandler((req, res, next) => eventController.deleteEvent(req, res, next)));

// ============ Event Details & Notices Routes ============
// PATCH /api/events/:id — Update event description (auth + organizer check in controller)
router.patch('/:id', auth, asyncHandler((req, res, next) => eventController.patchDescription(req, res, next)));

// POST /api/events/:id/notices — Add a notice (auth + organizer check in controller)
router.post('/:id/notices', auth, asyncHandler((req, res, next) => eventController.addNotice(req, res, next)));

// DELETE /api/events/:id/notices/:index — Remove a notice (auth + organizer check in controller)
router.delete('/:id/notices/:index', auth, asyncHandler((req, res, next) => eventController.deleteNotice(req, res, next)));

// GET /api/events/:id/dashboard — Get event dashboard stats (auth + organizer check in controller)
router.get('/:id/dashboard', auth, asyncHandler((req, res, next) => dashboardController.getDashboardStats(req, res, next)));

// GET /api/events/:id/export — Export event participants as CSV (auth + organizer check in controller)
router.get('/:id/export', auth, asyncHandler((req, res, next) => dashboardController.exportEventParticipants(req, res, next)));

module.exports = router;
