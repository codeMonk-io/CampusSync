const commentService = require('../services/commentService');

class CommentController {
  async getComments(req, res, next) {
    try {
      const limit = 20;
      const { cursor } = req.query;
      const eventId = req.params.id;
      
      const comments = await commentService.getComments(eventId, cursor, limit);
      res.json(comments);
    } catch (error) {
      next(error);
    }
  }

  async createComment(req, res, next) {
    try {
      const savedComment = await commentService.createComment(
        req.params.id,
        req.user.id,
        req.body.text
      );
      res.status(201).json(savedComment);
    } catch (error) {
      next(error);
    }
  }

  async deleteComment(req, res, next) {
    try {
      await commentService.deleteComment(req.params.commentId, req.user.id, req.user.role);
      res.json({ message: 'Comment deleted' });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new CommentController();
