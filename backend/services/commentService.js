const Comment = require('../models/Comment');

class CommentService {
  async getComments(eventId, cursor, limit = 20) {
    let query = { event: eventId };
    if (cursor) {
      query.createdAt = { $lt: new Date(cursor) };
    }

    return await Comment.find(query)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(limit);
  }

  async createComment(eventId, userId, text) {
    const newComment = new Comment({
      event: eventId,
      user: userId,
      text
    });
    const saved = await newComment.save();
    return await Comment.findById(saved._id).populate('user', 'name email');
  }

  async deleteComment(commentId, userId, role) {
    const comment = await Comment.findById(commentId);
    if (!comment) {
      const error = new Error('Comment not found');
      error.statusCode = 404;
      throw error;
    }

    if (comment.user.toString() !== userId && role !== 'organizer') {
      const error = new Error('Not authorized to delete this comment');
      error.statusCode = 403;
      throw error;
    }

    await Comment.findByIdAndDelete(commentId);
  }
}

module.exports = new CommentService();
