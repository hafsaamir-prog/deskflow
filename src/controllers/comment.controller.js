const commentService = require('../services/comment.service');

async function create(req, res, next) {
  try {
    const comment = await commentService.addComment(
      req.user,
      req.params.id,
      req.validated.body.body
    );
    res.status(201).json(comment);
  } catch (err) {
    next(err);
  }
}

async function list(req, res, next) {
  try {
    const items = await commentService.listComments(req.user, req.params.id);
    res.json({ items });
  } catch (err) {
    next(err);
  }
}

module.exports = { create, list };