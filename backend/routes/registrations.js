const express = require('express');
const RegistrationController = require('../controllers/registrationController');
const auth = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

module.exports = function(io) {
  const router = express.Router();
  const registrationController = new RegistrationController(io);

  // POST /api/events/:id/register (auth required)
  router.post('/events/:id/register', auth, asyncHandler((req, res, next) => registrationController.register(req, res, next)));

  // GET /api/events/:id/registrations (auth required)
  router.get('/events/:id/registrations', auth, asyncHandler((req, res, next) => registrationController.getRegistrations(req, res, next)));

  // GET /api/registrations/my (auth required)
  router.get('/registrations/my', auth, asyncHandler((req, res, next) => registrationController.getMyRegistrations(req, res, next)));

  // DELETE /api/events/:id/register (auth required)
  router.delete('/events/:id/register', auth, asyncHandler((req, res, next) => registrationController.unregister(req, res, next)));

  return router;
};


