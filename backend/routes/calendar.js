const express = require('express');
const router = express.Router();
const calendarController = require('../controllers/calendarController');
const auth = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/calendar/auth -> Redirects to Google
router.get('/auth', auth, asyncHandler((req, res, next) => calendarController.redirectToGoogle(req, res, next)));

// GET /api/calendar/callback -> Handles code exchange (Note: 'state' param handles auth)
router.get('/callback', asyncHandler((req, res, next) => calendarController.handleCallback(req, res, next)));

// POST /api/calendar/add -> Adds event to calendar
router.post('/add', auth, asyncHandler((req, res, next) => calendarController.addEvent(req, res, next)));

module.exports = router;
