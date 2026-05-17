const express = require('express');
const router = express.Router();

const asyncHandler = require('../utils/asyncHandler');
const { register, login, getMe } = require('../controllers/authController');
const auth = require('../middleware/auth');

// POST /api/auth/register
router.post('/register', asyncHandler(register));

// POST /api/auth/login
router.post('/login', asyncHandler(login));

// GET /api/auth/me (protected)
router.get('/me', auth, asyncHandler(getMe));

module.exports = router;