const express = require('express');
const router = express.Router();
const commentController = require('../controllers/commentController');
const auth = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/events/:id/comments
router.get('/events/:id/comments', asyncHandler((req, res, next) => commentController.getComments(req, res, next)));

// POST /api/events/:id/comments (auth required)
router.post('/events/:id/comments', auth, asyncHandler((req, res, next) => commentController.createComment(req, res, next)));

// DELETE /api/comments/:commentId (auth required)
router.delete('/comments/:commentId', auth, asyncHandler((req, res, next) => commentController.deleteComment(req, res, next)));

module.exports = router;
