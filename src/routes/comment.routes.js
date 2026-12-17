const express = require('express');
const router = express.Router({ mergeParams: true });
const ctrl = require('../controllers/comment.controller');
const auth = require('../middleware/auth');
const rbac = require('../middleware/rbac');
const validate = require('../middleware/validate');
const { addComment } = require('../validators/comment.schema');

router.get('/:id/comments', auth, rbac('admin', 'agent', 'customer'), ctrl.list);
router.post(
  '/:id/comments',
  auth,
  rbac('admin', 'agent', 'customer'),
  validate(addComment),
  ctrl.create
);

module.exports = router;